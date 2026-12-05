import type { AdmissionReceiptData, AdmissionReceiptQrImages } from "@/lib/admission-receipt";
import { formatAdmissionDateTime, getAdmissionReceiptContactNumbers } from "@/lib/admission-receipt";
import { admissionReceiptLogo } from "@/lib/admission-receipt-logo";

type AdmissionReceiptProps = {
  data: AdmissionReceiptData;
  qrImages: AdmissionReceiptQrImages;
};

function ReceiptCopy({
  copy,
  data,
  qrImages,
}: AdmissionReceiptProps & { copy: "Office Copy" | "Applicant Copy" }) {
  const fields: Array<[string, string]> = [
    ["Student Name", data.name],
    ["Student ID / Registration Number", data.studentCustomId || String(data.id)],
    ["Class", data.batchName],
    ["Group", data.academicGroup || "Not specified"],
    ["School", data.school || "Not specified"],
    ["Shift / Batch", [data.shift, data.batchName].filter(Boolean).join(" · ")],
    ["Admission Date & Time", formatAdmissionDateTime(data.admissionDate)],
    ["Admitting Teacher", data.admittingTeacher || "Not recorded"],
  ];

  return (
    <section className={`admission-receipt-copy ${copy === "Applicant Copy" ? "admission-receipt-applicant" : ""}`}>
      <header className="admission-receipt-header">
        <img className="admission-receipt-brand-mark" src={admissionReceiptLogo} alt="" />
        <div className="admission-receipt-brand-copy">
          <h1>Dynamic Coaching Center</h1>
          <p>STUDENT ADMISSION RECORD</p>
        </div>
        <strong className="admission-receipt-copy-label">{copy}</strong>
      </header>

      <div className="admission-receipt-details">
        {fields.map(([label, value]) => (
          <div className="admission-receipt-field" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      {copy === "Applicant Copy" && (
        <div className="admission-receipt-qr-grid" aria-label="Coaching center social links">
          <div className="admission-receipt-qr-card">
            <div className="admission-receipt-qr-image">
              {qrImages.whatsapp ? (
                <img src={qrImages.whatsapp} alt="QR code for the class WhatsApp group" />
              ) : (
                <span aria-hidden="true">—</span>
              )}
            </div>
            <div className="admission-receipt-qr-copy">
              <strong>Join Class WhatsApp Group</strong>
              <p>
                {!data.whatsappGroupUrl
                  ? "No WhatsApp invite is configured for this class."
                  : qrImages.whatsapp
                    ? "Scan to join your class group."
                    : "QR unavailable. Please ask the office for the invite."}
              </p>
            </div>
          </div>
          <div className="admission-receipt-qr-card">
            <div className="admission-receipt-qr-image">
              {qrImages.facebook ? (
                <img src={qrImages.facebook} alt="QR code for the official Facebook page" />
              ) : (
                <span aria-hidden="true">—</span>
              )}
            </div>
            <div className="admission-receipt-qr-copy">
              <strong>Official Facebook Page</strong>
              <p>
                {!data.facebookPageUrl
                  ? "Facebook page link is not configured."
                  : qrImages.facebook
                    ? "Scan to visit our official page."
                    : "QR unavailable. Please ask the office for the page link."}
              </p>
            </div>
          </div>
        </div>
      )}

      <footer className="admission-receipt-footer">
        {copy === "Applicant Copy" ? (
          <>
            <span>
              Contact: {getAdmissionReceiptContactNumbers(data.contactNumbers).join(" · ") || "Contact the coaching center office"}
            </span>
            <span>Address: {data.coachingAddress?.trim() || "Khotija Bhavan, Opposite to Bhumi Office (Lane beside Shahid Computer), Jaldi, Banshkhali, Chattogram"}</span>
            <span>Dynamic Coaching Center · Receipt ID {data.id}</span>
          </>
        ) : (
          <span>Dynamic Coaching Center | Office record · Receipt ID {data.id}</span>
        )}
      </footer>
    </section>
  );
}

export function AdmissionReceipt({ data, qrImages }: AdmissionReceiptProps) {
  return (
    <>
      <article id="admission-receipt-print" aria-label="Admission receipt">
        <ReceiptCopy copy="Office Copy" data={data} qrImages={qrImages} />
        <div className="admission-receipt-cutline" aria-hidden="true">
          <svg viewBox="0 0 24 24" focusable="false">
            <circle cx="6" cy="6" r="2.5" />
            <circle cx="6" cy="18" r="2.5" />
            <path d="m8 8 12 12M8 16 20 4" />
          </svg>
        </div>
        <ReceiptCopy copy="Applicant Copy" data={data} qrImages={qrImages} />
      </article>
      <style>{`
        #admission-receipt-print { display: none; }
        @media print {
          @page { size: A5 portrait; margin: 5mm; }
          html, body, #root {
            width: 100% !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
          }
          body * { visibility: hidden !important; }
          #admission-receipt-print, #admission-receipt-print * { visibility: visible !important; }
          #admission-receipt-print {
            display: grid !important;
            position: absolute !important;
            inset: 0 auto auto 0 !important;
            width: 138mm !important;
            height: 200mm !important;
            grid-template-rows: 1fr 2fr !important;
            row-gap: 4mm !important;
            overflow: hidden !important;
            color: #172033 !important;
            background: #fff !important;
            font-family: Arial, sans-serif !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .admission-receipt-copy {
            position: relative;
            box-sizing: border-box;
            width: 100%;
            height: 100%;
            overflow: hidden;
            padding: 2mm 3mm 1.5mm;
            border: .45mm solid #243b63;
            border-radius: 1.4mm;
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .admission-receipt-applicant::before {
            position: absolute;
            z-index: 0;
            inset: 24mm 0 20mm;
            content: "";
            background: url("${admissionReceiptLogo}") center / 67mm 67mm no-repeat;
            opacity: .055;
            pointer-events: none;
          }
          .admission-receipt-copy > * { position: relative; z-index: 1; }
          .admission-receipt-copy:first-child { grid-row: 1; }
          .admission-receipt-applicant { grid-row: 2; padding: 3mm 4mm 2mm; }
          .admission-receipt-header {
            display: grid;
            grid-template-columns: 11mm 1fr auto;
            align-items: center;
            gap: 2mm;
            min-height: 11mm;
            padding-bottom: 1mm;
            border-bottom: 1px solid #243b63;
          }
          .admission-receipt-brand-mark {
            display: flex;
            width: 10mm;
            height: 10mm;
            object-fit: contain;
          }
          .admission-receipt-brand-copy h1 {
            margin: 0;
            color: #182b4b;
            font-size: 12pt;
            font-weight: 800;
            line-height: 1.05;
          }
          .admission-receipt-brand-copy p {
            margin: 1mm 0 0;
            color: #64748b;
            font-size: 5.5pt;
            font-weight: 700;
            letter-spacing: .9px;
          }
          .admission-receipt-copy-label {
            display: inline-block;
            border: .3mm solid #243b63;
            border-radius: 10mm;
            padding: 1.2mm 3mm;
            color: #243b63;
            font-size: 8pt;
            white-space: nowrap;
          }
          .admission-receipt-applicant .admission-receipt-header {
            min-height: 16mm;
            padding-bottom: 1.5mm;
          }
          .admission-receipt-applicant .admission-receipt-brand-copy h1 { font-size: 16pt; }
          .admission-receipt-applicant .admission-receipt-brand-copy p { font-size: 7pt; }
          .admission-receipt-details {
            display: grid;
            grid-template-columns: 1fr 1fr;
            grid-auto-rows: minmax(7mm, auto);
            gap: .7mm 2mm;
            padding-top: 1.5mm;
          }
          .admission-receipt-applicant .admission-receipt-details {
            grid-auto-rows: minmax(10mm, auto);
            gap: 1.2mm 3mm;
            padding-top: 2.5mm;
          }
          .admission-receipt-field {
            min-width: 0;
            padding: .7mm 1.2mm;
            border: .25mm solid #dbe3ec;
            border-radius: 1mm;
            background: #f8fafc !important;
          }
          .admission-receipt-field span {
            display: block;
            color: #64748b;
            font-size: 5.5pt;
            font-weight: 700;
            letter-spacing: .25px;
            line-height: 1.1;
            text-transform: uppercase;
          }
          .admission-receipt-field strong {
            display: block;
            margin-top: .5mm;
            overflow-wrap: anywhere;
            color: #172033;
            font-size: 7pt;
            font-weight: 700;
            line-height: 1.1;
          }
          .admission-receipt-applicant .admission-receipt-field span { font-size: 6.2pt; }
          .admission-receipt-applicant .admission-receipt-field strong { font-size: 8.5pt; }
          .admission-receipt-qr-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 3mm;
            margin-top: 8mm;
          }
          .admission-receipt-qr-card {
            display: grid;
            grid-template-columns: 27mm 1fr;
            align-items: center;
            gap: 2mm;
            min-width: 0;
            height: 31mm;
            box-sizing: border-box;
            padding: 1mm 1.5mm;
            border: .3mm solid #dbe3ec;
            border-radius: 1mm;
            background: #fbfcfe !important;
          }
          .admission-receipt-qr-image {
            display: flex;
            width: 26mm;
            height: 26mm;
            align-items: center;
            justify-content: center;
            border: .2mm solid #e2e8f0;
            background: #fff !important;
            color: #94a3b8;
            font-size: 15pt;
          }
          .admission-receipt-qr-image img {
            display: block;
            width: 25mm;
            height: 25mm;
            object-fit: contain;
          }
          .admission-receipt-qr-copy strong {
            display: block;
            color: #243b63;
            font-size: 7.2pt;
            font-weight: 700;
            line-height: 1.15;
          }
          .admission-receipt-qr-copy p {
            margin: 1mm 0 0;
            color: #64748b;
            font-size: 6.6pt;
            line-height: 1.15;
          }
          .admission-receipt-footer {
            position: absolute;
            right: 4mm;
            bottom: 2mm;
            left: 4mm;
            display: flex;
            flex-direction: column;
            gap: 1mm;
            padding-top: 1.5mm;
            border-top: .25mm solid #cbd5e1;
            color: #172033;
            font-size: 8pt;
            font-weight: 700;
            line-height: 1.2;
          }
          .admission-receipt-cutline {
            position: absolute;
            z-index: 2;
            top: calc(33.333% + .667mm);
            right: 0;
            left: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 0;
            border-top: .3mm dashed #94a3b8;
          }
          .admission-receipt-cutline svg {
            position: absolute;
            width: 6mm;
            height: 6mm;
            padding: .5mm;
            color: #475569;
            background: #fff;
            fill: none;
            stroke: currentColor;
            stroke-linecap: round;
            stroke-linejoin: round;
            stroke-width: 1.7;
          }
        }
      `}</style>
    </>
  );
}
