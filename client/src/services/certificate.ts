import { jsPDF } from 'jspdf';

interface CertificateData {
  certificateId?: string;
  sessionId: string;
  username: string;
  mode: string;
  score: number;
  startedAt: string;
  completedAt: string;
  completedRooms: string[];
}

export function downloadCertificate(data: CertificateData) {
  if (!['x-ray', 'code-breaker', 'spot-the-scam']
    .every(room => data.completedRooms.includes(room))) {
    throw new Error('All chambers must be completed.');
  }

  if (data.mode === 'multiplayer' && !data.certificateId) {
    throw new Error('Server-issued certificate required.');
  }

  const elapsed = Date.parse(data.completedAt) -
    Date.parse(data.startedAt);

  if (!Number.isFinite(elapsed) || elapsed < 0) {
    throw new Error('Invalid mission completion time.');
  }

  const seconds = Math.floor(elapsed / 1000);

  const duration =
    String(Math.floor(seconds / 60)).padStart(2, '0') +
    ':' +
    String(seconds % 60).padStart(2, '0');

  const date = new Date(data.completedAt).toLocaleDateString(
    'en-GB',
    { day: 'numeric', month: 'long', year: 'numeric' }
  );

  const certificateId =
    data.certificateId ||
    'LOCAL-' + data.sessionId.replace(/^arena_|^solo_/, '').toUpperCase();

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const W = 297;
  const H = 210;

  const gold = '#D4B978';
  const white = '#F1EEE6';
  const muted = '#A4AEC0';
  const navy = '#080B12';

  doc.setFillColor(navy);
  doc.rect(0, 0, W, H, 'F');

  doc.setDrawColor(gold);
  doc.setLineWidth(0.65);
  doc.rect(7, 7, W - 14, H - 14);

  doc.setLineWidth(0.2);
  doc.rect(10, 10, W - 20, H - 20);

  // Decorative geometric corners
  for (const [x, y, dx, dy] of [
    [13, 13, 1, 1],
    [W - 13, 13, -1, 1],
    [13, H - 13, 1, -1],
    [W - 13, H - 13, -1, -1]
  ]) {
    doc.setLineWidth(1.1);
    doc.line(x, y, x + dx * 20, y);
    doc.line(x, y, x, y + dy * 20);
  }

  function center(
    value: string,
    y: number,
    size: number,
    color: string,
    font = 'helvetica',
    style = 'normal'
  ) {
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(color);
    doc.text(value, W / 2, y, { align: 'center' });
  }

  // Brand identity
  center('B L A C K S I T E', 27, 19, gold, 'helvetica', 'bold');
  center('C Y B E R   E S C A P E   R O O M S', 35, 9, muted);

  doc.setDrawColor(gold);
  doc.setLineWidth(0.25);
  doc.line(100, 41, 197, 41);

  center('Certificate of Achievement', 57, 32, gold, 'times', 'bold');
  center('THIS CERTIFICATE IS PRESENTED TO', 69, 10, muted);

  // Personalized recipient
  doc.setFont('times', 'bold');
  let nameSize = 34;
  doc.setFontSize(nameSize);

  while (doc.getTextWidth(data.username) > 245 && nameSize > 12) {
    nameSize--;
    doc.setFontSize(nameSize);
  }

  center(data.username, 88, nameSize, white, 'times', 'bold');

  doc.line(65, 94, 232, 94);

  center(
    'For successfully completing all three cybersecurity chambers',
    105, 12, white
  );

  center(
    'and demonstrating analytical reasoning, digital awareness',
    112, 12, white
  );

  center(
    'and responsible security decision-making.',
    119, 12, white
  );

  // Mission statistics
  const stats = [
    { x: 77, label: 'MISSION XP', value: String(data.score) },
    { x: 148.5, label: 'COMPLETION TIME', value: duration },
    { x: 220, label: 'CHAMBERS CLEARED', value: '3 / 3' }
  ];

  for (const stat of stats) {
    doc.setDrawColor('#4B4434');
    doc.setLineWidth(0.3);
    doc.roundedRect(stat.x - 30, 128, 60, 25, 2, 2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(19);
    doc.setTextColor(gold);
    doc.text(stat.value, stat.x, 139, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(muted);
    doc.text(stat.label, stat.x, 147, { align: 'center' });
  }

  center(
    data.mode === 'multiplayer'
      ? 'BLACKSITE ARENA'
      : 'SOLO OPERATIVE',
    162, 10, gold, 'helvetica', 'bold'
  );

  // Faculty authorization area
  doc.setDrawColor(gold);
  doc.line(27, 177, 102, 177);
  doc.line(195, 177, 270, 177);

  doc.setFontSize(9);
  doc.setTextColor(white);
  doc.text('Faculty authorization', 64.5, 183, { align: 'center' });
  doc.text(date, 232.5, 174, { align: 'center' });
  doc.text('Completion date', 232.5, 183, { align: 'center' });

  // Decorative achievement seal
  doc.setDrawColor(gold);
  doc.setLineWidth(0.6);
  doc.circle(148.5, 177, 10);
  doc.circle(148.5, 177, 8);
  center('BS', 179, 13, gold, 'times', 'bold');

  center(certificateId, 193, 7, muted);
  center(
    data.certificateId
      ? 'SERVER-ISSUED ACHIEVEMENT RECORD'
      : 'LOCAL ACHIEVEMENT - NOT SERVER VERIFIED',
    198, 6, muted
  );

  const filename = data.username
    .replace(/[^a-zA-Z0-9_-]/g, '_');

  doc.save(`BLACKSITE-${filename}-Certificate.pdf`);
}
