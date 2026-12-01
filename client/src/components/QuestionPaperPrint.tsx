import { getQuestionMarks, type QuestionBankRecord } from "@shared/question-bank";

type QuestionPaperPrintProps = {
  title: string;
  className: string;
  subject: string;
  duration: string;
  targetMarks: number;
  questions: QuestionBankRecord[];
  includeAnswerKey: boolean;
};

function QuestionContent({ question, answerKey }: { question: QuestionBankRecord; answerKey: boolean }) {
  const content = question.content;
  return (
    <article className="question-paper-item">
      {question.kind === "CQ" ? (
        <>
          <div className="question-paper-stem">
            <strong>উদ্দীপক</strong>
            <p>{content.stem}</p>
            {content.stemImageDataUrl && <img src={content.stemImageDataUrl} alt="Creative question stem" />}
          </div>
          <ol className="question-paper-subquestions">
            {(content.subQuestions ?? []).map((part) => (
              <li key={part.label}>
                <span>{part.label}. {part.prompt}</span>
                <b>{part.marks}</b>
                {answerKey && part.modelAnswer && <p className="question-paper-answer">{part.modelAnswer}</p>}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <p>{content.prompt}</p>
          {content.imageDataUrl && <img src={content.imageDataUrl} alt="Question illustration" />}
          {question.kind === "MCQ" && (
            <div className="question-paper-options">
              {(content.options ?? []).map((option, index) => (
                <span key={`${index}-${option}`}>{String.fromCharCode(65 + index)}. {option}</span>
              ))}
            </div>
          )}
          {answerKey && question.kind === "MCQ" && <p className="question-paper-answer">Answer: {content.correctAnswer}</p>}
          {answerKey && question.kind === "SQ" && content.modelAnswer && <p className="question-paper-answer">{content.modelAnswer}</p>}
        </>
      )}
      <span className="question-paper-marks">{getQuestionMarks(question)} marks</span>
    </article>
  );
}

export function QuestionPaperPrint(props: QuestionPaperPrintProps) {
  const { title, className, subject, duration, targetMarks, questions, includeAnswerKey } = props;
  return (
    <>
      <style>{`
        .question-paper-print { display: none; }
        @page { size: A4; margin: 16mm; }
        @media print {
          body * { visibility: hidden !important; }
          .question-paper-print, .question-paper-print * { visibility: visible !important; }
          @font-face {
            font-family: "Noto Sans Bengali";
            src: url("/fonts/NotoSansBengali-Regular.ttf") format("truetype");
            font-weight: 400;
          }
          @font-face {
            font-family: "Noto Sans Bengali";
            src: url("/fonts/NotoSansBengali-Bold.ttf") format("truetype");
            font-weight: 700;
          }
          .question-paper-print {
            display: block !important; position: absolute; inset: 0; width: 100%;
            background: #fff; color: #111;
            font-family: "Noto Sans Bengali", Arial, sans-serif;
            font-size: 11pt; line-height: 1.75;
          }
          .question-paper-print h1 { font-size: 19pt; margin: 0; }
          .question-paper-print h2 { font-size: 13pt; margin: 20px 0 8px; border-bottom: 1px solid #333; padding-bottom: 4px; }
          .question-paper-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 5px 18px; border: 1px solid #777; padding: 10px; margin: 14px 0 20px; }
          .question-paper-item { position: relative; break-inside: avoid; border-bottom: 1px solid #bbb; padding: 12px 36px 12px 0; }
          .question-paper-item img { display: block; max-width: 75%; max-height: 220px; object-fit: contain; margin: 8px 0; }
          .question-paper-stem { border: 1px solid #aaa; padding: 10px; margin-bottom: 8px; }
          .question-paper-subquestions { padding-left: 22px; }
          .question-paper-subquestions li { margin: 5px 0; padding-right: 30px; position: relative; }
          .question-paper-subquestions li > b { position: absolute; right: 0; }
          .question-paper-options { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; margin-top: 8px; }
          .question-paper-marks { position: absolute; top: 12px; right: 0; font-size: 9pt; white-space: nowrap; }
          .question-paper-answer { color: #444; font-style: italic; margin: 5px 0 0; }
          .question-paper-footer { border-top: 1px solid #888; padding-top: 8px; margin-top: 26px; font-size: 9pt; text-align: center; }
        }
      `}</style>
      <section className="question-paper-print question-bank-bengali">
        <header style={{ textAlign: "center", borderBottom: "2px solid #1e3a5f", paddingBottom: 10 }}>
          <h1>Dynamic Coaching Center</h1>
          <div>EXAMINATION PAPER</div>
        </header>
        <div className="question-paper-meta">
          <div><strong>Exam:</strong> {title || "Untitled Exam"}</div>
          <div><strong>Class:</strong> {className}</div>
          <div><strong>Subject:</strong> {subject}</div>
          <div><strong>Duration:</strong> {duration || "Not specified"}</div>
          <div><strong>Total marks:</strong> {targetMarks}</div>
          <div><strong>Questions selected:</strong> {questions.length}</div>
        </div>
        {questions.map((question, index) => (
          <div key={question.id}>
            {index === 0 || questions[index - 1].kind !== question.kind ? (
              <h2>{question.kind === "CQ" ? "Creative Questions (CQ)" : question.kind === "SQ" ? "Short Questions (SQ)" : "Multiple Choice Questions (MCQ)"}</h2>
            ) : null}
            <div style={{ fontSize: "9pt", color: "#555", marginTop: 4 }}>
              {question.chapter}
            </div>
            <QuestionContent question={question} answerKey={includeAnswerKey} />
          </div>
        ))}
        <footer className="question-paper-footer">
          Dynamic Coaching Center · {includeAnswerKey ? "Answer key included" : "Answer key not included"}
        </footer>
      </section>
    </>
  );
}
