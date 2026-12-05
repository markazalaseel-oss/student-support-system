// Demo users for the "Signed in as" menu. Public, because the menu has to be
// filled before anyone is signed in.
const express = require('express');
const { db } = require('../db');

const router = express.Router();

const allUsers = db.prepare(`
  SELECT id, name, role FROM users
  ORDER BY CASE role WHEN 'student' THEN 1 WHEN 'agent' THEN 2 ELSE 3 END, name`);

router.get('/', (req, res) => res.json(allUsers.all()));

module.exports = router;
