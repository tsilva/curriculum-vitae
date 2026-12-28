import { StoryDialog } from "./StoryDialog";

// Each index starts a chapter in the quoted paragraphs of data/tldr.md.
const chapters = [
  { title: "PROLOGUE", start: 0 },
  { title: "FIRST_CONTACT", start: 1 },
  { title: "HELLO_WORLD", start: 2 },
  { title: "GOING_PRO", start: 3 },
  { title: "EARLY_SYMPTOMS", start: 4 },
  { title: "THE_PLOT_TWIST", start: 5 },
  { title: "FULLY_AI_PILLED", start: 7 },
];

export function Backstory({ tldr }: { tldr: string }) {
  const paragraphs = tldr.split(/\r?\n/)
    .filter(line => line.startsWith(">"))
    .map(line => line.replace(/^>\s*/, "").replaceAll("<br>", "").trim())
    .filter(Boolean)
    .map(line => line
      .replace('href="#-neuralj"', 'href="/projects/neuralj/"')
      .replace(/href="#-(microsoft|tynker|hive-solutions)"/g, 'href="#employer-$1"')
      .replaceAll('target="_blank"', 'target="_blank" rel="noopener noreferrer"')
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>"));

  const story = chapters
    .filter(({ start }) => start < paragraphs.length)
    .map(({ title, start }, i) => ({
      title,
      content: (
        <>
          {paragraphs.slice(start, chapters[i + 1]?.start).map((html, index) => (
            <p key={index} dangerouslySetInnerHTML={{ __html: html }} />
          ))}
          {title === "EARLY_SYMPTOMS" && (
            <p>
              <a href="https://github.com/tsilva/college-cerebro" target="_blank" rel="noopener noreferrer">
                My first neural network in C++ ↗
              </a>
            </p>
          )}
        </>
      ),
    }));

  return story.length ? <StoryDialog chapters={story} /> : null;
}
