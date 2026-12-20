const { query, withTransaction } = require('../config/db');

async function verifyMembership(conversationId, userId) {
  const { rows } = await query(
    'SELECT id FROM conversation_members WHERE conversation_id = $1 AND user_id = $2',
    [conversationId, userId]
  );
  return rows.length > 0;
}

exports.getChatUsers = async (req, res, next) => {
  try {
    const search = (req.query.search || '').trim();
    const roleFilter = (req.query.role || '').trim();
    const conditions = ['u.id <> $1', 'u.is_active = TRUE', `u.role IN ('student', 'faculty', 'admin')`];
    const params = [req.user.id];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR COALESCE(sd.name, fd.name, '') ILIKE $${params.length})`);
    }
    if (roleFilter && ['student', 'faculty', 'admin'].includes(roleFilter)) {
      params.push(roleFilter);
      conditions.push(`u.role = $${params.length}`);
    }

    const { rows } = await query(
      `SELECT u.id, u.full_name, u.email, u.role, u.avatar_url,
              COALESCE(sd.name, fd.name, 'Administration') AS department_name,
              COALESCE(fp.designation, sp.hall_ticket_no, 'Administrator') AS subtitle
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN departments sd ON sd.id = sp.department_id
       LEFT JOIN faculty_profiles fp ON fp.user_id = u.id
       LEFT JOIN departments fd ON fd.id = fp.department_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY u.role ASC, u.full_name ASC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getConversations = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.id, c.last_message_at, c.created_at,
              other_u.id AS peer_id,
              other_u.full_name AS peer_name,
              other_u.role AS peer_role,
              other_u.avatar_url AS peer_avatar,
              COALESCE(sd.name, fd.name, 'Administration') AS peer_department,
              last_m.body AS last_message,
              last_m.sender_id AS last_message_sender_id,
              last_m.created_at AS last_message_created_at,
              (SELECT COUNT(*)::int FROM messages m2
               WHERE m2.conversation_id = c.id AND m2.sender_id <> $1 AND m2.is_read = FALSE) AS unread_count
       FROM conversations c
       JOIN conversation_members me ON me.conversation_id = c.id AND me.user_id = $1
       JOIN conversation_members peer_cm ON peer_cm.conversation_id = c.id AND peer_cm.user_id <> $1
       JOIN users other_u ON other_u.id = peer_cm.user_id
       LEFT JOIN student_profiles sp ON sp.user_id = other_u.id
       LEFT JOIN departments sd ON sd.id = sp.department_id
       LEFT JOIN faculty_profiles fp ON fp.user_id = other_u.id
       LEFT JOIN departments fd ON fd.id = fp.department_id
       LEFT JOIN LATERAL (
         SELECT body, sender_id, created_at FROM messages
         WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1
       ) last_m ON TRUE
       WHERE c.is_group = FALSE
       ORDER BY COALESCE(last_m.created_at, c.created_at) DESC`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.getOrCreateConversation = async (req, res, next) => {
  try {
    const recipientId = Number(req.body.recipientId);
    if (!recipientId || recipientId === req.user.id) {
      return res.status(400).json({ message: 'Valid recipient user ID is required.' });
    }

    const userCheck = await query('SELECT id FROM users WHERE id = $1 AND is_active = TRUE', [recipientId]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Recipient user not found.' });
    }

    // Check existing 1-to-1 conversation
    const existing = await query(
      `SELECT c.id FROM conversations c
       JOIN conversation_members cm1 ON cm1.conversation_id = c.id AND cm1.user_id = $1
       JOIN conversation_members cm2 ON cm2.conversation_id = c.id AND cm2.user_id = $2
       WHERE c.is_group = FALSE
       LIMIT 1`,
      [req.user.id, recipientId]
    );

    if (existing.rows.length > 0) {
      return res.json({ conversationId: existing.rows[0].id, created: false });
    }

    const conversationId = await withTransaction(async (client) => {
      const cRes = await client.query(
        'INSERT INTO conversations (is_group, created_by) VALUES (FALSE, $1) RETURNING id',
        [req.user.id]
      );
      const cid = cRes.rows[0].id;
      await client.query(
        'INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2), ($1, $3)',
        [cid, req.user.id, recipientId]
      );
      return cid;
    });

    return res.status(201).json({ conversationId, created: true });
  } catch (err) {
    return next(err);
  }
};

exports.getMessages = async (req, res, next) => {
  try {
    const conversationId = Number(req.params.conversationId);
    const isMember = await verifyMembership(conversationId, req.user.id);
    if (!isMember) {
      return res.status(403).json({ message: 'Forbidden: You are not a participant in this conversation.' });
    }

    // Mark incoming messages as read
    await query(
      `UPDATE messages SET is_read = TRUE, read_at = NOW()
       WHERE conversation_id = $1 AND sender_id <> $2 AND is_read = FALSE`,
      [conversationId, req.user.id]
    );

    const { rows } = await query(
      `SELECT m.id, m.conversation_id, m.sender_id, m.body, m.is_read, m.read_at, m.created_at,
              u.full_name AS sender_name, u.avatar_url AS sender_avatar, u.role AS sender_role
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at ASC`,
      [conversationId]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const { conversationId, recipientId, body } = req.body;
    const text = (body || '').trim();
    if (!text) return res.status(400).json({ message: 'Message cannot be empty.' });

    let targetConvId = conversationId ? Number(conversationId) : null;

    if (targetConvId) {
      const isMember = await verifyMembership(targetConvId, req.user.id);
      if (!isMember) {
        return res.status(403).json({ message: 'Forbidden: You are not a participant in this conversation.' });
      }
    } else if (recipientId) {
      const recId = Number(recipientId);
      if (recId === req.user.id) {
        return res.status(400).json({ message: 'Cannot send a message to yourself.' });
      }
      const existing = await query(
        `SELECT c.id FROM conversations c
         JOIN conversation_members cm1 ON cm1.conversation_id = c.id AND cm1.user_id = $1
         JOIN conversation_members cm2 ON cm2.conversation_id = c.id AND cm2.user_id = $2
         WHERE c.is_group = FALSE LIMIT 1`,
        [req.user.id, recId]
      );
      if (existing.rows.length > 0) {
        targetConvId = existing.rows[0].id;
      } else {
        targetConvId = await withTransaction(async (client) => {
          const cRes = await client.query(
            'INSERT INTO conversations (is_group, created_by) VALUES (FALSE, $1) RETURNING id',
            [req.user.id]
          );
          const cid = cRes.rows[0].id;
          await client.query(
            'INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2), ($1, $3)',
            [cid, req.user.id, recId]
          );
          return cid;
        });
      }
    } else {
      return res.status(400).json({ message: 'Either conversationId or recipientId is required.' });
    }

    const msgRes = await withTransaction(async (client) => {
      const m = await client.query(
        `INSERT INTO messages (conversation_id, sender_id, body) VALUES ($1, $2, $3)
         RETURNING id, conversation_id, sender_id, body, is_read, read_at, created_at`,
        [targetConvId, req.user.id, text]
      );
      await client.query('UPDATE conversations SET last_message_at = NOW() WHERE id = $1', [targetConvId]);
      return m.rows[0];
    });

    return res.status(201).json({
      ...msgRes,
      sender_name: req.user.full_name,
      sender_role: req.user.role,
      sender_avatar: req.user.avatar_url,
    });
  } catch (err) {
    return next(err);
  }
};

exports.markMessageRead = async (req, res, next) => {
  try {
    const messageId = Number(req.params.id);
    const { rows } = await query('SELECT conversation_id, sender_id FROM messages WHERE id = $1', [messageId]);
    if (rows.length === 0) return res.status(404).json({ message: 'Message not found.' });

    const isMember = await verifyMembership(rows[0].conversation_id, req.user.id);
    if (!isMember) return res.status(403).json({ message: 'Forbidden.' });

    if (rows[0].sender_id !== req.user.id) {
      await query('UPDATE messages SET is_read = TRUE, read_at = NOW() WHERE id = $1', [messageId]);
    }
    return res.json({ message: 'Marked as read.' });
  } catch (err) {
    return next(err);
  }
};
