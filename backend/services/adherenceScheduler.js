const cron = require('node-cron');
const User = require('../models/User');
const Prescription = require('../models/Prescription');
const { sendMissedMedicationAlert } = require('../utils/smsGateway');

// STEP 2: Background Cron Engine
const checkAdherence = async () => {
  console.log('[CRON] Running 10-minute non-compliance adherence check...');
  
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istTime = new Date(now.getTime() + (now.getTimezoneOffset() * 60000) + istOffset);
  const currentTimeStr = istTime.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

  try {
    const users = await User.find({}).populate('prescriptions').populate('dependents.prescriptions');
    
    for (const user of users) {
      const phoneNumber = user.phoneNumber;
      if (!phoneNumber) continue;

      // Check Caregiver's Profile
      for (const prescription of user.prescriptions) {
        if (!prescription || !prescription.medications) continue;
        
        let modified = false;
        for (const med of prescription.medications) {
          if (med.time && med.time <= currentTimeStr && med.status === 'Pending') {
            med.status = 'Missed';
            modified = true;
            await sendMissedMedicationAlert(phoneNumber, user.name, med.name, med.time);
          }
        }
        if (modified) await prescription.save();
      }

      // Check Dependent Profiles
      for (const dependent of user.dependents) {
        if (!dependent.prescriptions) continue;
        for (const prescription of dependent.prescriptions) {
          if (!prescription || !prescription.medications) continue;
          
          let modified = false;
          for (const med of prescription.medications) {
            if (med.time && med.time <= currentTimeStr && med.status === 'Pending') {
              med.status = 'Missed';
              modified = true;
              await sendMissedMedicationAlert(phoneNumber, dependent.name, med.name, med.time);
            }
          }
          if (modified) await prescription.save();
        }
      }
    }
  } catch (error) {
    console.error("[CRON] Adherence check failed:", error);
  }
};

// STEP 4: Automatic Status Reset Trigger
const resetStatusMidnight = async () => {
  console.log('[CRON] Running midnight status reset to Pending...');
  try {
    const today = new Date();
    await Prescription.updateMany(
      {},
      { 
        $set: { 
          "medications.$[].status": "Pending",
          "medications.$[].lastCheckedDate": today
        } 
      }
    );
    console.log('[CRON] Successfully reset all medication compliance flags for the new day.');
  } catch (error) {
    console.error("[CRON] Midnight reset failed:", error);
  }
};

// Mount schedule polling loop (Every 10 mins)
cron.schedule('*/10 * * * *', checkAdherence);

// Mount midnight reset (00:00 every day)
cron.schedule('0 0 * * *', resetStatusMidnight);

module.exports = { checkAdherence, resetStatusMidnight };
