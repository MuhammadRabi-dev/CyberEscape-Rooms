import type { MentorConfig, MentorId } from './types';

export const MENTOR_CONFIGS: Record<MentorId, MentorConfig> = {
  pixel: {
    id: 'pixel',
    name: 'PIXEL',
    codeName: 'PX-01 // CIPHER RECON',
    title: 'Cyber Hacker Companion',
    role: 'THE HACKER',
    specialty: 'Hidden Pattern Recognition, Ciphers & Cryptanalysis',
    personality: 'Playful, curious, and quick-witted',
    primaryColor: '#46E6D4',
    secondaryColor: '#9CC8FF',
    glowColor: 'rgba(70, 230, 212, 0.7)',
    statusText: 'ONLINE // AUDIO SYNCED',
    imageSrc: '/characters/pixel.png',
    introMessage:
      "Hey, operative! I'm PIXEL. Ready to decode the unknown?",
    lines: {
      welcome: "Hey, operative! I'm PIXEL. Ready to decode the unknown?",
      hoverSubtitle: "Psst! Found something interesting?",
      startMission: "Systems online. Let's breach the mystery!",
      hint: "Look closer. Patterns hide in plain sight.",
      correct: "Brilliant! That's how hackers think!",
      incorrect: "Not quite. Every mistake reveals a clue.",
      roomComplete: "Access granted! One step closer to freedom."
    },
    voice: {
      pitch: 0.88,
      rate: 1.12,
      lang: 'en-US',
      preferredVoiceNames: ['Google UK English Male', 'Microsoft David', 'Microsoft Guy', 'Daniel', 'Alex', 'Google US English']
    },
    dialogueItems: [
      {
        id: 'welcome',
        label: '👋 Welcome',
        prompt: 'Introduce yourself, PIXEL.',
        response: "Hey, operative! I'm PIXEL. Ready to decode the unknown?"
      },
      {
        id: 'startMission',
        label: '🚀 Start Mission',
        prompt: 'Ready to begin the breach protocol?',
        response: "Systems online. Let's breach the mystery!"
      },
      {
        id: 'hint',
        label: '💡 Pattern Hint',
        prompt: 'Give me a tactical hint on patterns.',
        response: "Look closer. Patterns hide in plain sight."
      },
      {
        id: 'correct',
        label: '🎯 Target Solved',
        prompt: 'Did we crack the cipher correctly?',
        response: "Brilliant! That's how hackers think!"
      },
      {
        id: 'incorrect',
        label: '⚠️ Breach Error',
        prompt: 'What happens if we make a mistake?',
        response: "Not quite. Every mistake reveals a clue."
      },
      {
        id: 'roomComplete',
        label: '🔓 Room Complete',
        prompt: 'Status on the current security chamber?',
        response: "Access granted! One step closer to freedom."
      }
    ]
  },
  nova: {
    id: 'nova',
    name: 'NOVA',
    codeName: 'NV-02 // TELEMETRY CORE',
    title: 'Intelligence Analyst',
    role: 'THE ANALYST',
    specialty: 'System Logs, Network Telemetry & Threat Surface Analysis',
    personality: 'Analytical, calm, and methodical',
    primaryColor: '#C084FC',
    secondaryColor: '#E879F9',
    glowColor: 'rgba(192, 132, 252, 0.7)',
    statusText: 'TELEMETRY STREAM: SYNCHRONIZING',
    introMessage:
      "Greetings Operative. I am NOVA. Stand by for statistical guidance.",
    lines: {
      welcome: "Telemetry feeds active. Let us calculate our vector.",
      hoverSubtitle: "Analyzing system telemetry...",
      startMission: "Telemetry channels engaged. Observing network nodes.",
      hint: "Examine data throughput anomalies for the clearest path.",
      correct: "Hypothesis confirmed. System entropy stabilized.",
      incorrect: "Variance detected. Re-evaluating telemetry feeds.",
      roomComplete: "Subnet cleared. Uplink stabilized."
    },
    voice: {
      pitch: 0.95,
      rate: 1.0,
      lang: 'en-US',
      preferredVoiceNames: ['Google UK English Female', 'Victoria', 'Samantha']
    },
    dialogueItems: [
      {
        id: 'telemetry',
        label: '📊 Telemetry',
        prompt: 'What telemetry feeds are available?',
        response: 'Monitoring node throughput, latency jitter, and exfiltration vectors across all 3 secure chambers.'
      }
    ]
  },
  z3ro: {
    id: 'z3ro',
    name: 'Z3RO',
    codeName: 'ZR-03 // DEFENSE PROTOCOL',
    title: 'Tactical Strategist',
    role: 'THE STRATEGIST',
    specialty: 'Active Countermeasures, Zero-Trust Hardening & Incident Response',
    personality: 'Intense, tactical, and vigilant',
    primaryColor: '#FF4057',
    secondaryColor: '#FB7185',
    glowColor: 'rgba(255, 64, 87, 0.7)',
    statusText: 'COUNTERMEASURES: ARMED',
    introMessage:
      "Operative, Z3RO speaking. Facility perimeter is compromised. We isolate, purge, and fortify.",
    lines: {
      welcome: "Perimeter on alert. Stand fast and prepare countermeasures.",
      hoverSubtitle: "Threat radar scanning sectors...",
      startMission: "Defcon 1 engaged. Move fast, execute clean.",
      hint: "Attack vectors exploit unpatched assumptions. Fortify your flank.",
      correct: "Threat neutralized. Perimeter hold secured.",
      incorrect: "Intrusion warning! Adapt and counterattack.",
      roomComplete: "Sector pacified. Advancing to next checkpoint."
    },
    voice: {
      pitch: 0.85,
      rate: 1.05,
      lang: 'en-US',
      preferredVoiceNames: ['Google UK English Male', 'Daniel', 'Alex']
    },
    dialogueItems: [
      {
        id: 'defense',
        label: '🛡️ Defense Status',
        prompt: 'What is our tactical posture?',
        response: 'Defcon 1. Zero-trust isolation active across Sector 07.'
      }
    ]
  }
};
