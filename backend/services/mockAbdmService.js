/**
 * ABDM (Ayushman Bharat Digital Mission) Gateway Simulator & FHIR R4 Generator
 * 
 * Simulates:
 * 1. Aadhaar OTP generation (UIDAI-ABDM Gateway OTP Auth Mock)
 * 2. Aadhaar e-KYC verification and ABHA generation
 * 3. FHIR R4 ABDM-compliant Digital Health Locker record generation
 * 
 * Complies with National Resource Centre for EHR Standards (NRCES) / NDHM FHIR specifications.
 */

const crypto = require('crypto');

// In-memory transaction cache for demo OTP verifications (TTL 10 mins)
const txnStore = new Map();

/**
 * Clean expired transactions periodically
 */
setInterval(() => {
  const now = Date.now();
  for (const [id, txn] of txnStore.entries()) {
    if (now - txn.createdAt > 10 * 60 * 1000) {
      txnStore.delete(id);
    }
  }
}, 60 * 1000).unref();

/**
 * Request an Aadhaar OTP mock via ABDM Gateway
 * @param {string} aadhaarNumber - 12-digit Aadhaar number
 * @returns {Promise<Object>} Transaction details and masked Aadhaar
 */
const requestAadhaarOtpMock = async (aadhaarNumber) => {
  if (!aadhaarNumber) {
    const error = new Error('Aadhaar number is required.');
    error.statusCode = 400;
    throw error;
  }

  // Strip whitespaces and hyphens
  const sanitizedAadhaar = String(aadhaarNumber).replace(/[\s-]/g, '');

  // Validate 12-digit numeric format
  if (!/^\d{12}$/.test(sanitizedAadhaar)) {
    const error = new Error('Invalid Aadhaar number. It must be exactly 12 numeric digits.');
    error.statusCode = 400;
    throw error;
  }

  // Generate unique transaction ID
  const txnId = `txn_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const maskedAadhaar = `XXXX-XXXX-${sanitizedAadhaar.slice(8)}`;

  // Store in cache for verification
  txnStore.set(txnId, {
    txnId,
    aadhaar: sanitizedAadhaar,
    maskedAadhaar,
    createdAt: Date.now()
  });

  return {
    success: true,
    txnId,
    maskedAadhaar,
    message: 'OTP sent successfully to the Aadhaar-linked mobile number (Demo OTP: 123456)',
    expiresIn: 600
  };
};

/**
 * Verify Aadhaar OTP and generate ABHA Number & Address
 * @param {string} txnId - Transaction ID received from requestAadhaarOtpMock
 * @param {string} otp - 6-digit OTP (Demo code: '123456')
 * @param {Object} user - User object from request/database
 * @returns {Promise<Object>} Verified ABHA metadata
 */
const verifyAadhaarOtpMock = async (txnId, otp, user = {}) => {
  if (!txnId) {
    const error = new Error('Transaction ID (txnId) is required.');
    error.statusCode = 400;
    throw error;
  }

  if (!otp || String(otp).trim() !== '123456') {
    const error = new Error('Invalid OTP. For ABDM Sandbox simulation, please use demo OTP "123456".');
    error.statusCode = 400;
    throw error;
  }

  // Generate official-formatted ABHA Number: 91-XXXX-XXXX-XXXX
  const rand4a = Math.floor(1000 + Math.random() * 9000);
  const rand4b = Math.floor(1000 + Math.random() * 9000);
  const rand4c = Math.floor(1000 + Math.random() * 9000);
  const abhaNumber = `91-${rand4a}-${rand4b}-${rand4c}`;

  // Generate personalized ABHA Address (e.g. rahul123@abdm)
  const baseName = (user.name || user.email?.split('@')[0] || 'citizen')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 10);
  const suffix = Math.floor(100 + Math.random() * 900);
  const abhaAddress = `${baseName || 'patient'}${suffix}@abdm`;

  // Infer or synthesize realistic demographic KYC metadata
  const gender = user.gender || (user.healthPassport?.gender) || 'M';
  const age = user.healthPassport?.age || 28;
  const birthYear = new Date().getFullYear() - age;
  const dateOfBirth = user.dateOfBirth || `${birthYear}-05-18`;

  // Clean up transaction
  txnStore.delete(txnId);

  const abhaDetails = {
    abhaNumber,
    abhaAddress,
    isAbhaVerified: true,
    kycStatus: 'VERIFIED',
    gender,
    dateOfBirth,
    linkedAt: new Date()
  };

  return {
    success: true,
    message: 'Aadhaar e-KYC verified successfully by ABDM Gateway Simulator.',
    abhaDetails,
    kycProfile: {
      name: user.name || 'Verified Citizen',
      abhaNumber,
      abhaAddress,
      gender,
      dateOfBirth,
      mobile: user.phoneNumber || '+919876543210',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      pincode: '560001',
      verificationSource: 'ABDM_UIDAI_GATEWAY_SANDBOX_V1'
    }
  };
};

/**
 * Generate an ABDM-compliant FHIR R4 JSON Bundle for Digital Health Locker
 * @param {string} abhaAddress - Citizen's ABHA address (e.g. user@abdm)
 * @param {string|Array} diagnosis - Clinical diagnosis description or array
 * @param {Array} medications - Array of prescribed medications
 * @param {Object} patientDetails - Optional demographic overrides
 * @returns {Object} ABDM NRCES FHIR R4 Bundle
 */
const generateFhirHealthRecord = (abhaAddress, diagnosis, medications, patientDetails = {}) => {
  const timestamp = new Date().toISOString();
  const bundleId = `bundle-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const compositionId = `comp-${Date.now()}`;
  const patientId = `patient-${crypto.randomBytes(4).toString('hex')}`;
  const practitionerId = `practitioner-dr-aarogya`;

  const patientName = patientDetails.name || 'Aarogya Patient';
  const patientGender = (patientDetails.gender || 'unknown').toLowerCase();
  const patientDob = patientDetails.dateOfBirth || '1995-01-01';
  const safeAbhaAddress = abhaAddress || 'citizen@abdm';

  // Normalize diagnosis text
  let conditionText = 'General Medical Consultation & Wellness Assessment';
  if (Array.isArray(diagnosis) && diagnosis.length > 0) {
    conditionText = diagnosis.map(d => (typeof d === 'string' ? d : d.name || d.condition)).join(', ');
  } else if (typeof diagnosis === 'string' && diagnosis.trim()) {
    conditionText = diagnosis.trim();
  }

  // Normalize medication list
  let medList = [];
  if (Array.isArray(medications) && medications.length > 0) {
    medList = medications.map((med, index) => {
      if (typeof med === 'string') {
        return {
          id: `med-req-${index + 1}`,
          name: med,
          dosage: 'As directed by physician',
          frequency: 'Once daily'
        };
      }
      return {
        id: `med-req-${index + 1}`,
        name: med.name || 'Prescribed Medicine',
        dosage: med.dosage || med.instruction || '1 tablet after meals',
        frequency: med.frequency || 'Daily'
      };
    });
  } else {
    // Default mock therapeutic medications for realistic health locker preview
    medList = [
      { id: 'med-req-1', name: 'Metformin Hydrochloride 500mg', dosage: '1 tablet twice daily after meals', frequency: 'Twice daily' },
      { id: 'med-req-2', name: 'Vitamin D3 (Cholecalciferol 60,000 IU)', dosage: '1 capsule weekly with milk', frequency: 'Weekly' }
    ];
  }

  // Build FHIR MedicationRequest resources
  const medicationEntries = medList.map(med => ({
    fullUrl: `urn:uuid:${med.id}`,
    resource: {
      resourceType: 'MedicationRequest',
      id: med.id,
      meta: {
        profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/MedicationRequest']
      },
      status: 'active',
      intent: 'order',
      medicationCodeableConcept: {
        coding: [
          {
            system: 'http://snomed.info/sct',
            code: '373873005',
            display: med.name
          }
        ],
        text: med.name
      },
      subject: {
        reference: `Patient/${patientId}`,
        display: patientName
      },
      authoredOn: timestamp,
      requester: {
        reference: `Practitioner/${practitionerId}`,
        display: 'Dr. Aarogya Clinical AI Assistant'
      },
      dosageInstruction: [
        {
          text: `${med.dosage} (${med.frequency})`,
          timing: {
            code: {
              text: med.frequency
            }
          }
        }
      ]
    }
  }));

  // Condition Resource
  const conditionId = `condition-${Date.now()}`;
  const conditionEntry = {
    fullUrl: `urn:uuid:${conditionId}`,
    resource: {
      resourceType: 'Condition',
      id: conditionId,
      meta: {
        profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Condition']
      },
      clinicalStatus: {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
            code: 'active',
            display: 'Active'
          }
        ]
      },
      verificationStatus: {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/condition-ver-status',
            code: 'confirmed',
            display: 'Confirmed'
          }
        ]
      },
      category: [
        {
          coding: [
            {
              system: 'http://terminology.hl7.org/CodeSystem/condition-category',
              code: 'encounter-diagnosis',
              display: 'Encounter Diagnosis'
            }
          ]
        }
      ],
      code: {
        text: conditionText
      },
      subject: {
        reference: `Patient/${patientId}`,
        display: patientName
      },
      recordedDate: timestamp
    }
  };

  // Patient Resource
  const patientEntry = {
    fullUrl: `urn:uuid:${patientId}`,
    resource: {
      resourceType: 'Patient',
      id: patientId,
      meta: {
        profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient']
      },
      identifier: [
        {
          type: {
            coding: [
              {
                system: 'https://healthid.ndhm.gov.in',
                code: 'ABHA',
                display: 'Ayushman Bharat Health Account'
              }
            ]
          },
          system: 'https://healthid.ndhm.gov.in',
          value: safeAbhaAddress
        }
      ],
      name: [
        {
          text: patientName
        }
      ],
      gender: ['male', 'female', 'other'].includes(patientGender) ? patientGender : 'unknown',
      birthDate: patientDob
    }
  };

  // Practitioner Resource
  const practitionerEntry = {
    fullUrl: `urn:uuid:${practitionerId}`,
    resource: {
      resourceType: 'Practitioner',
      id: practitionerId,
      meta: {
        profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Practitioner']
      },
      identifier: [
        {
          system: 'https://abdm.gov.in/registry/practitioner',
          value: 'ABDM-MOCK-REG-98712'
        }
      ],
      name: [
        {
          text: 'Dr. Aarogya Clinical AI Assistant'
        }
      ]
    }
  };

  // Composition Resource (Document Header)
  const compositionEntry = {
    fullUrl: `urn:uuid:${compositionId}`,
    resource: {
      resourceType: 'Composition',
      id: compositionId,
      meta: {
        versionId: '1',
        lastUpdated: timestamp,
        profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/PrescriptionRecord']
      },
      identifier: {
        system: 'https://ndhm.in/phr',
        value: `PR-${Date.now()}`
      },
      status: 'final',
      type: {
        coding: [
          {
            system: 'http://snomed.info/sct',
            code: '440545006',
            display: 'Prescription record'
          }
        ],
        text: 'Prescription Record'
      },
      subject: {
        reference: `Patient/${patientId}`,
        display: patientName
      },
      date: timestamp,
      author: [
        {
          reference: `Practitioner/${practitionerId}`,
          display: 'Dr. Aarogya Clinical AI Assistant'
        }
      ],
      title: 'Digital Health Locker Prescription Record',
      custodian: {
        display: 'Aarogya AI Health Systems'
      },
      section: [
        {
          title: 'Clinical Diagnosis',
          code: {
            coding: [
              {
                system: 'http://snomed.info/sct',
                code: '439401001',
                display: 'Diagnosis'
              }
            ]
          },
          entry: [{ reference: `Condition/${conditionId}` }]
        },
        {
          title: 'Prescribed Medications',
          code: {
            coding: [
              {
                system: 'http://snomed.info/sct',
                code: '721912009',
                display: 'Medication summary'
              }
            ]
          },
          entry: medList.map(med => ({ reference: `MedicationRequest/${med.id}` }))
        }
      ]
    }
  };

  // Assemble Complete FHIR R4 Bundle
  const fhirBundle = {
    resourceType: 'Bundle',
    id: bundleId,
    meta: {
      versionId: '1',
      lastUpdated: timestamp,
      profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle']
    },
    identifier: {
      system: 'https://ndhm.in/phr',
      value: `ABDM-DOC-${Date.now()}`
    },
    type: 'document',
    timestamp: timestamp,
    entry: [
      compositionEntry,
      patientEntry,
      practitionerEntry,
      conditionEntry,
      ...medicationEntries
    ]
  };

  return fhirBundle;
};

module.exports = {
  requestAadhaarOtpMock,
  verifyAadhaarOtpMock,
  generateFhirHealthRecord
};
