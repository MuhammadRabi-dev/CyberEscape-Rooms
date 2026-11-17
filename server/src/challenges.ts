export interface Challenge {
  id: string;
  roomId: string; // 'x-ray', 'code-breaker', 'spot-the-scam'
  title: string;
  prompt: string;
  options?: string[]; // For multiple choice / scams
  answerKey: string; // Correct answer
  explanation: string;
  concept: string;
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
  version: string;
  active: boolean;
}

export const CHALLENGES: Challenge[] = [
  // Room 1: Digital Footprint X-Ray
  {
    id: 'xray-001',
    roomId: 'x-ray',
    title: 'Password Reuse & Weak Pattern Analysis',
    prompt: 'Analyze sample profile credentials: username "student_ali", password "pakistan123", email "ali.khan@gmail.com". Identify the primary risk factors.',
    options: [
      'Strong unique password with high entropy',
      'Weak predictable password incorporating dictionary words and personal info',
      'Biometric cryptographic key',
      'Secure multi-factor authentication token'
    ],
    answerKey: 'Weak predictable password incorporating dictionary words and personal info',
    explanation: 'Using common words like "pakistan123" makes passwords vulnerable to dictionary and brute-force attacks. Password reuse across accounts multiplies exposure.',
    concept: 'Password Hygiene & Digital Footprint',
    points: 100,
    difficulty: 'easy',
    version: '1.0.0',
    active: true
  },
  {
    id: 'xray-002',
    roomId: 'x-ray',
    title: 'Public Social Media Data Exposure',
    prompt: 'A student posts their university admission slip showing CNIC partial digits, phone number, and birth date publicly on Instagram. What is the digital footprint risk?',
    options: [
      'Zero risk since data is public',
      'Identity impersonation and social engineering data gathering',
      'Automatic scholarship upgrade',
      'Encrypted cloud storage activation'
    ],
    answerKey: 'Identity impersonation and social engineering data gathering',
    explanation: 'Exposing personal identifiers (CNIC, phone, DOB) allows attackers to impersonate you with service providers, reset passwords, or craft convincing targeted phishing.',
    concept: 'Digital Footprint Exposure',
    points: 100,
    difficulty: 'medium',
    version: '1.0.0',
    active: true
  },

  // Room 2: Code Breaker
  {
    id: 'code-001',
    roomId: 'code-breaker',
    title: 'Caesar Cipher Decryption',
    prompt: 'Decrypt the intercepted secret message "KHOOR" using a backward shift of 3 (ROT-3). What is the original message?',
    options: ['HELLO', 'WORLD', 'CYBER', 'SECURE'],
    answerKey: 'HELLO',
    explanation: 'KHOOR shifted backward by 3 letters in the alphabet yields H-E-L-L-O. Caesar ciphers shift letters by a fixed number but provide zero security for modern communications.',
    concept: 'Substitution Cipher & Encoding vs Encryption',
    points: 100,
    difficulty: 'easy',
    version: '1.0.0',
    active: true
  },
  {
    id: 'code-002',
    roomId: 'code-breaker',
    title: 'Base64 Encoding vs Encryption',
    prompt: 'The string "Q3liZXJTZWN1cmV=", encoded in Base64, represents a secret payload. Is Base64 considered encryption?',
    options: [
      'Yes, it scrambles data so nobody can read it without a secret key',
      'No, Base64 is encoding/representation format, easily decoded without any secret key',
      'Yes, it uses AES-256 bit military encryption',
      'It is a hardware biometric signature'
    ],
    answerKey: 'No, Base64 is encoding/representation format, easily decoded without any secret key',
    explanation: 'Base64 translates binary data into ASCII characters for transmission safety. Anyone can instantly decode Base64—it offers zero confidentiality or encryption.',
    concept: 'Encoding vs Encryption',
    points: 100,
    difficulty: 'medium',
    version: '1.0.0',
    active: true
  },

  // Room 3: Spot the Scam (10+ Pakistan-relevant scenarios)
  {
    id: 'scam-001',
    roomId: 'spot-the-scam',
    title: 'JazzCash / Easypaisa Prize Scam',
    prompt: '"Mubarak! Aap ka Rs. 50,000 ka JazzCash lucky draw nikla hai. Apnay account ki PIN aur OTP SMS par bhejiye taakay raqam transfer ho sakay."',
    options: [
      'Legitimate official prize notification from telecom provider',
      'Fraudulent social engineering scam attempting to steal OTP & PIN',
      'Automated software update notification',
      'Bank loyalty cashback reward'
    ],
    answerKey: 'Fraudulent social engineering scam attempting to steal OTP & PIN',
    explanation: 'No legitimate service asks for your confidential PIN or OTP via SMS or phone call. This is a classic mobile-wallet impersonation scam.',
    concept: 'Mobile-Wallet Impersonation & OTP Theft',
    points: 100,
    difficulty: 'easy',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-002',
    roomId: 'spot-the-scam',
    title: 'Fake Courier Parcel Delivery Fee',
    prompt: '"Your TCS/Leopards parcel is pending due to unpaid customs clearance fee of Rs. 250. Click link http://tcs-track-pk.net/pay to release package."',
    options: [
      'Real delivery tracking message with secure payment gateway',
      'Lookalike domain phishing scam designed to steal credit card / wallet credentials',
      'Government tax portal notification',
      'University library book notice'
    ],
    answerKey: 'Lookalike domain phishing scam designed to steal credit card / wallet credentials',
    explanation: 'Couriers never collect clearance fees via suspicious third-party links (`tcs-track-pk.net`). Lookalike domains are engineered to mimic trusted brands.',
    concept: 'Lookalike Domains & Phishing Links',
    points: 100,
    difficulty: 'easy',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-003',
    roomId: 'spot-the-scam',
    title: 'Fake University Job Offer with Registration Fee',
    prompt: '"Congratulations! You are selected as Data Analyst at Higher Education Commission (HEC). Deposit Rs. 1,500 processing fee to easypaisa account 0300-XXXXXXX to confirm joining."',
    options: [
      'Standard government recruitment onboarding process',
      'Employment fraud scam extracting upfront fees from job seekers',
      'Scholarship grant deposit',
      'Official university payroll verification'
    ],
    answerKey: 'Employment fraud scam extracting upfront fees from job seekers',
    explanation: 'Legitimate organizations and government bodies never charge job applicants processing or registration fees. This is a predatory job scam.',
    concept: 'Fake Job Offers & Advance-Fee Fraud',
    points: 100,
    difficulty: 'medium',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-004',
    roomId: 'spot-the-scam',
    title: 'WhatsApp Account Hacking via 6-Digit Code',
    prompt: '"Hello, I accidentally sent my WhatsApp verification code to your number. Can you please forward me the 6-digit SMS code you just received?"',
    options: [
      'Friendly user who made a typing mistake',
      'Social engineering attack attempting to hijack your WhatsApp account',
      'Telecom network signal test',
      'Automated customer support check'
    ],
    answerKey: 'Social engineering attack attempting to hijack your WhatsApp account',
    explanation: 'Attackers trigger a WhatsApp registration code for your phone number and trick you into sending them the 6-digit SMS code to take over your account.',
    concept: 'Account Takeover & Social Engineering',
    points: 100,
    difficulty: 'medium',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-005',
    roomId: 'spot-the-scam',
    title: 'Fake Utility Bill Disconnection Threat',
    prompt: '"Dear Consumer, your electricity meter (LESCO/KE) will be disconnected tonight at 8 PM due to unpaid bill of Rs. 14,500. Call helpline 0300-1234567 immediately."',
    options: [
      'Standard automated utility warning with official shortcode',
      'Urgency-based impersonation scam designed to force panic and unauthorized payment',
      'Solar panel installation advertisement',
      'Meter reading confirmation'
    ],
    answerKey: 'Urgency-based impersonation scam designed to force panic and unauthorized payment',
    explanation: 'Scammers create intense urgency and fear of disconnection to trick victims into calling fraudulent numbers or transferring money to personal accounts.',
    concept: 'Urgency Tactics & Utility Impersonation',
    points: 100,
    difficulty: 'medium',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-006',
    roomId: 'spot-the-scam',
    title: 'Free Netflix / Free Internet Data Scam',
    prompt: '"Get 100GB Free Internet Data from Zong/Jazz for Pakistan Independence Day! Click here to share on WhatsApp and claim: http://free-internet-gov.pk"',
    options: [
      'Official telecom corporate promotion',
      'Clickbait phishing campaign harvesting personal info and spreading malware via share loops',
      'Government digital literacy grant',
      'Wi-Fi router firmware update'
    ],
    answerKey: 'Clickbait phishing campaign harvesting personal info and spreading malware via share loops',
    explanation: 'Too-good-to-be-true offers ("Free 100GB") using unofficial domains (`free-internet-gov.pk`) are viral phishing lures designed to steal data.',
    concept: 'Clickbait Phishing & Viral Lures',
    points: 100,
    difficulty: 'easy',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-007',
    roomId: 'spot-the-scam',
    title: 'Bank Account Blocked Security Alert',
    prompt: '"Dear Customer, your HBL/MCB debit card is blocked due to suspicious activity. Verify your CNIC and ATM PIN by calling 021-3888XXXX to unblock."',
    options: [
      'Standard bank automated security freeze',
      'Phishing scam impersonating banking institutions to capture financial credentials',
      'ATM machine maintenance alert',
      'Branch relocation notice'
    ],
    answerKey: 'Phishing scam impersonating banking institutions to capture financial credentials',
    explanation: 'Banks will never ask for your ATM PIN, password, or full CNIC verification over phone calls or SMS.',
    concept: 'Banking Impersonation & Credential Harvesting',
    points: 100,
    difficulty: 'medium',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-008',
    roomId: 'spot-the-scam',
    title: 'Benazir Income Support Programme (BISP) Fake Grant',
    prompt: '"BISP Update: Rs. 25,000 relief stipend approved for your family. Send your CNIC number and mother maiden name to representative at WhatsApp 0300-999XXXX."',
    options: [
      'Official government welfare disbursement channel',
      'Social welfare scam exploiting economic vulnerability to collect identity records',
      'NADRA biometric verification service',
      'Census data collection'
    ],
    answerKey: 'Social welfare scam exploiting economic vulnerability to collect identity records',
    explanation: 'Scammers target welfare programs (like BISP) to harvest CNIC numbers and personal details for fraudulent SIM issuance or loan scams.',
    concept: 'Welfare Program Impersonation',
    points: 100,
    difficulty: 'medium',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-009',
    roomId: 'spot-the-scam',
    title: 'Malicious APK App Installation (Fake Ehsaas App)',
    prompt: '"Download the official government Ehsaas/Benazir Android app (.apk file directly from link) to check your cash grant instantly."',
    options: [
      'Safe application from Google Play Store',
      'Sideloaded malicious APK containing spyware or SMS stealer trojan',
      'Official iOS App Store utility',
      'Standard browser extension'
    ],
    answerKey: 'Sideloaded malicious APK containing spyware or SMS stealer trojan',
    explanation: 'Downloading apps outside official app stores via direct APK links is a major vector for malware that intercepts banking SMS OTPs.',
    concept: 'Untrusted App Installation & Malware Sideloading',
    points: 100,
    difficulty: 'hard',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-010',
    roomId: 'spot-the-scam',
    title: 'Cryptocurrency Giveaway Impersonation',
    prompt: '"Elon Musk / Pakistani Tech Leader is doubling all Bitcoin/Crypto sent to wallet address 1A2b3C4D... Send now to receive 2X back!"',
    options: [
      'Legitimate philanthropic crypto airdrop',
      'Classic crypto double-down scam where sent funds are instantly stolen with no return',
      'Decentralized finance staking yield',
      'Official blockchain network gas fee refund'
    ],
    answerKey: 'Classic crypto double-down scam where sent funds are instantly stolen with no return',
    explanation: 'Cryptocurrency giveaways requiring upfront funds are fraudulent scams. Once crypto transactions are broadcast on-chain, they are irreversible.',
    concept: 'Cryptocurrency Scams & Irreversible Transactions',
    points: 100,
    difficulty: 'hard',
    version: '1.0.0',
    active: true
  }
];
