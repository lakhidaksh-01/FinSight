export interface KnowledgeChunk {
  section: string;
  content: string;
}

const MAX_CHUNK_CHARS = 1800;
const SECTION_PREFIX = "Section: ";

interface MarkdownSection {
  title: string;
  paragraphs: string[];
}

function splitLongText(text: string, maxLength: number): string[] {
  const pieces: string[] = [];
  let remaining = text.trim();

  while (remaining.length > maxLength) {
    let splitAt = remaining.lastIndexOf(" ", maxLength);
    if (splitAt < 1) {
      splitAt = maxLength;
    }
    pieces.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) {
    pieces.push(remaining);
  }
  return pieces;
}

export function chunkMarkdown(markdown: string): KnowledgeChunk[] {
  const sections: MarkdownSection[] = [];
  const headingPath: string[] = [];
  let currentSection: MarkdownSection = { title: "Document", paragraphs: [] };
  let paragraphLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      currentSection.paragraphs.push(paragraphLines.join("\n"));
      paragraphLines = [];
    }
  };

  const flushSection = () => {
    flushParagraph();
    if (currentSection.paragraphs.length > 0) {
      sections.push(currentSection);
    }
  };

  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      flushSection();
      const level = heading[1].length;
      headingPath.length = level - 1;
      headingPath[level - 1] = heading[2].trim();
      currentSection = {
        title: headingPath.filter(Boolean).join(" > "),
        paragraphs: [line],
      };
    } else if (line.trim() === "") {
      flushParagraph();
    } else {
      paragraphLines.push(line);
    }
  }
  flushSection();

  const chunks: KnowledgeChunk[] = [];
  for (const section of sections) {
    const prefix = `${SECTION_PREFIX}${section.title}\n\n`;
    const maxContentLength = MAX_CHUNK_CHARS - prefix.length;
    let content = "";

    const emit = () => {
      if (content) {
        chunks.push({ section: section.title, content: `${prefix}${content}` });
        content = "";
      }
    };

    for (const paragraph of section.paragraphs) {
      for (const piece of splitLongText(paragraph, maxContentLength)) {
        const separator = content ? "\n\n" : "";
        if (content.length + separator.length + piece.length > maxContentLength) {
          emit();
        }
        content += `${content ? "\n\n" : ""}${piece}`;
      }
    }
    emit();
  }

  return chunks;
}
