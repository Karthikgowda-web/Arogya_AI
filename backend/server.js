if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
}
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const translationMiddleware = require('./middleware/translation');
const apiRoutes = require('./routes/api');
const ocrRoutes = require('./routes/ocr');
const interactionsRoutes = require('./routes/interactions');
const symptomsRoutes = require('./routes/symptoms');
const translateRoutes = require('./routes/translate');
const translateAllRoutes = require('./routes/translateAll');
const appLocalizationRoutes = require('./routes/appLocalization');
const chatRoutes = require('./routes/chat');
const bloodReportRoutes = require('./routes/bloodReport');
const remindersRoutes = require('./routes/reminders');
const prescriptionsRoutes = require('./routes/prescriptions');
const activityRoutes = require('./routes/activity');
const userRoutes = require('./routes/user');
const authRoutes = require('./routes/auth');
const geminiVoiceRoutes = require('./routes/geminiVoice');
const vapiWebhookRouter = require('./routes/vapiWebhook');
const notificationRoutes = require('./routes/notifications');
const abhaRoutes = require('./routes/abhaRoutes');
const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(cors({
  origin: function (origin, callback) {
    // Allow local host origins and Vercel cloud deployments
    if (!origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) || /\.vercel\.app$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(translationMiddleware);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);
app.use('/api/ocr', ocrRoutes);
app.use('/api/interactions', interactionsRoutes);
app.use('/api/symptoms', symptomsRoutes);
app.use('/api/translate', translateRoutes);
app.use('/api/translate-all', translateAllRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/blood-report', bloodReportRoutes);
app.use('/api/reminders', remindersRoutes);
app.use('/api/prescriptions', prescriptionsRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/app-localization', appLocalizationRoutes);
app.use('/api/user', userRoutes);
app.use('/api/voice', geminiVoiceRoutes);
app.use('/api/voice', vapiWebhookRouter);
app.use('/api/notifications', notificationRoutes);
app.use('/api/abha', abhaRoutes);

// Basic Health Check
app.get('/', (req, res) => {
  res.json({ message: 'Aarogya AI API is running...' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('GLOBAL ERROR:', err);
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

const PORT = process.env.PORT || 5002;

const http = require('http');
const { Server } = require('socket.io');
const { startReminderScheduler } = require('./services/reminderScheduler');

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*", // allow frontend access
    methods: ["GET", "POST"]
  }
});

// Expose io object globally for routes to dispatch live events
app.set('io', io);

io.on('connection', (socket) => {
  console.log(`Client connected to WebSockets: ${socket.id}`);
});

// Initialize automated medication reminder cron job
startReminderScheduler(io);

// Start background medication reminder cron worker
require('./workers/reminderCron');
require('./services/adherenceScheduler');

server.listen(PORT, () => {
  console.log(`🚀 Arogya AI Server is officially alive and listening on port ${PORT}`);
});
