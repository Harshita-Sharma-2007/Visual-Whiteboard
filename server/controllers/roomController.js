const roomStore = require('../redis/roomStore');
const { v4: uuidv4 } = require('uuid');

const verifyRoom = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    
    if (!roomId) {
      return res.status(400).json({ error: 'Room ID is required' });
    }

    // Get current elements and users to verify presence
    const elements = await roomStore.getElements(roomId);
    
    // We treat all syntactically valid roomIds as valid, but send information about 
    // whether the room is active (contains drawing components) or represents a brand new workspace.
    return res.status(200).json({
      roomId,
      exists: elements.length > 0,
      elementCount: elements.length
    });
  } catch (error) {
    next(error);
  }
};

const createRoom = async (req, res, next) => {
  try {
    const roomId = uuidv4();
    return res.status(201).json({ roomId });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  verifyRoom,
  createRoom
};
