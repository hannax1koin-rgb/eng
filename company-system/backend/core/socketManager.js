const socketIo = require('socket.io');
const systemState = require('./systemState');
const queueManager = require('./queueManager');

let io;

module.exports = {
    init: (server) => {
        io = socketIo(server, {
            cors: {
                origin: '*', // For demo purposes. In production, restrict to frontend URLs
                methods: ['GET', 'POST']
            }
        });

        io.on('connection', (socket) => {
            console.log('Client connected:', socket.id);

            // Send initial metrics
            socket.emit('metrics', systemState.getMetrics(queueManager.getQueueSize()));

            socket.on('disconnect', () => {
                console.log('Client disconnected:', socket.id);
            });
        });

        // Broadcast metrics every 2 seconds
        setInterval(() => {
            if (io) {
                io.emit('metrics', systemState.getMetrics(queueManager.getQueueSize()));
            }
        }, 2000);

        return io;
    },
    getIo: () => {
        if (!io) {
            throw new Error('Socket.io not initialized!');
        }
        return io;
    }
};
