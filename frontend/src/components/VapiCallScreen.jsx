import React from 'react';
import NativeVoiceAgent from './NativeVoiceAgent';

// Vapi integration removed in favor of 100% free Native browser Web Speech API.
// No longer importing @vapi-ai/web or using VITE_VAPI_PUBLIC_KEY

export default function VapiCallScreen({ userId }) {
  // We forward the user ID to the NativeVoiceAgent as profileContextId
  return <NativeVoiceAgent profileContextId={userId} />;
}
