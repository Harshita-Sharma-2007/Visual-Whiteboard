const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');

router.post('/create', roomController.createRoom);
router.get('/:roomId', roomController.verifyRoom);

module.exports = router;
