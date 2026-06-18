const cron = require('node-cron');
const User = require('../models/User');
const Medication = require('../models/Medication'); // Reference to your existing medication schedules
const { sendSMSAlert } = require('../services/notificationService');

// Run a background scan routine every single minute to detect scheduled dosages
cron.schedule('* * * * *', async () => {
  console.log('Running automated database reminder scanner loop...');
  
  const currentTime = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }); // "20:00"

  try {
    // Query all scheduled pills configured for the current layout minute timestamp
    const activeReminders = await Medication.find({ scheduledTime: currentTime, isArchived: false });

    for (const reminder of activeReminders) {
      // Query the specific user record from MongoDB to extract their preferences and verified phone string
      const userRecord = await User.findById(reminder.userId);
      
      if (userRecord && userRecord.preferences.medicationReminders && userRecord.phoneNumber) {
        const textMessage = `💊 Arogya AI Reminder: Hello ${userRecord.name}, it is time to take your medication: ${reminder.medicationName}. Please take it with food as advised.`;
        
        // Dispatch live message array bundle to the user's cell hardware instantly
        await sendSMSAlert(userRecord.phoneNumber, textMessage);
      }
    }
  } catch (error) {
    console.error("Cron worker routing exception logged:", error);
  }
});
