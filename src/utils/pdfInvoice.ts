import { jsPDF } from 'jspdf';
import type { BookingRecord, TravelerType } from '../types.ts';
import { formatCurrency } from './format.ts';

export function downloadBookingInvoicePdf(booking: BookingRecord, travelerType: TravelerType): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(27, 94, 32); // #1B5E20 Deep Forest
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('SafarPakistan — Official Trip Invoice', 40, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Booking Reference: SP-${booking.id.toString().padStart(5, '0')}   |   Generated ${new Date().toLocaleDateString()}`, 40, 66);

  let y = 120;
  doc.setTextColor(11, 60, 93); // #0B3C5D Deep Ocean
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Traveler & Trip Summary', 40, y);

  y += 20;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(55, 71, 79); // #37474F Slate Grey
  const summaryLines = [
    `Traveler: ${booking.traveler?.name ?? 'Guest Traveler'} (${booking.traveler?.travelerType ?? travelerType} — ${booking.traveler?.country ?? 'Pakistan'})`,
    `Destination: ${booking.city?.name ?? 'Pakistan'} (${booking.city?.region ?? ''} Region)`,
    `Start Date: ${booking.startDate}   |   Duration: ${booking.days} Days   |   Travelers: ${booking.persons} Person(s)`,
    `Package Tier: ${booking.budgetLevel}   |   Hotel: ${booking.hotelName}`,
    `Ground Transport: ${booking.transportPref}`,
    `Booking Status: ${booking.status}`,
  ];
  for (const line of summaryLines) {
    doc.text(line, 40, y);
    y += 17;
  }

  // Guide details
  y += 12;
  doc.setTextColor(11, 60, 93);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Assigned Local Guide', 40, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(55, 71, 79);
  if (booking.guide) {
    doc.text(`Guide: ${booking.guide.user?.name ?? booking.guide.name ?? 'Verified Guide'} (${booking.guide.languages})`, 40, y);
    y += 16;
    doc.text(`Daily Fee: ${formatCurrency(booking.guide.feePerDay, travelerType)} × ${booking.days} days`, 40, y);
    y += 16;
  } else {
    doc.text('Self-guided itinerary (no dedicated guide selected)', 40, y);
    y += 16;
  }

  // Flight details
  y += 14;
  doc.setTextColor(11, 60, 93);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Flight Details (Sample Schedule & Fares)', 40, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(55, 71, 79);

  if (booking.outboundFlight) {
    const f = booking.outboundFlight;
    doc.text(
      `Outbound: ${f.airline} ${f.flightNo} · ${f.fromAirport?.iataCode ?? ''} -> ${f.toAirport?.iataCode ?? ''} · ${f.departureTime} - ${f.arrivalTime} (${f.flightClass})`,
      40,
      y,
    );
    y += 16;
    doc.text(`Outbound Fare: ${formatCurrency(f.fare, travelerType)} × ${booking.persons} passenger(s)`, 40, y);
    y += 18;
  } else {
    doc.text('Outbound Flight: None selected (Overland / Own arrangement)', 40, y);
    y += 16;
  }

  if (booking.returnFlight) {
    const rf = booking.returnFlight;
    doc.text(
      `Return: ${rf.airline} ${rf.flightNo} · ${rf.fromAirport?.iataCode ?? ''} -> ${rf.toAirport?.iataCode ?? ''} · ${rf.departureTime} - ${rf.arrivalTime} (${rf.flightClass})`,
      40,
      y,
    );
    y += 16;
    doc.text(`Return Fare: ${formatCurrency(rf.fare, travelerType)} × ${booking.persons} passenger(s)`, 40, y);
    y += 18;
  }

  // Payment box
  y += 16;
  doc.setFillColor(232, 245, 233); // #E8F5E9 Mint Mist
  doc.roundedRect(40, y, pageWidth - 80, 92, 6, 6, 'F');
  doc.setTextColor(27, 94, 32);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Payment & Total Amount', 56, y + 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(55, 71, 79);
  doc.text(`Method: ${booking.payment?.method ?? 'Pending'}   |   Status: ${booking.payment?.status ?? 'Pending'}`, 56, y + 48);
  doc.text(`Transaction Reference: ${booking.payment?.referenceCode ?? 'N/A'}`, 56, y + 66);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(11, 60, 93);
  doc.text(`Total: ${formatCurrency(booking.totalCost, travelerType)}`, pageWidth - 56, y + 56, { align: 'right' });

  // Footer note
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 125, 133);
  doc.text(
    'Note: Flight fares and schedules shown are demo sample schedules for planning purposes. Always confirm live schedules prior to travel.',
    40,
    770,
  );
  doc.text('SafarPakistan Travel Planning Platform — Malaika Ali Ashraf', 40, 786);

  doc.save(`SafarPakistan-Invoice-${booking.id}.pdf`);
}
