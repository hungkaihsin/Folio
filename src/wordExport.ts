import { zip } from "./zip";

export const wordMime =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function xmlText(text: string) {
  return text
    .replace(
      /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,
      "",
    )
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function exportWord(pages: string[]) {
  const text = pages.map(xmlText);
  if (!text.some((page) => page.trim()))
    throw new Error(
      "The selected pages have no selectable text to export to Word.",
    );

  const paragraphs = text
    .map((page, index) =>
      page
        .trimEnd()
        .split(/\r?\n[ \t]*\r?\n/)
        .map((paragraph, row) => {
          const properties =
            index > 0 && row === 0 ? "<w:pPr><w:pageBreakBefore/></w:pPr>" : "";
          const runs = paragraph
            .split(/\r?\n/)
            .map((line) =>
              line
                .split("\t")
                .map((part) => `<w:t xml:space="preserve">${part}</w:t>`)
                .join("<w:tab/>"),
            )
            .join("<w:br/>");
          return `<w:p>${properties}<w:r>${runs}</w:r></w:p>`;
        })
        .join(""),
    )
    .join("");

  const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const encoder = new TextEncoder();
  return zip([
    {
      name: "[Content_Types].xml",
      bytes: encoder.encode(`${declaration}
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`),
    },
    {
      name: "_rels/.rels",
      bytes: encoder.encode(`${declaration}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`),
    },
    {
      name: "word/document.xml",
      bytes: encoder.encode(`${declaration}
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${paragraphs}<w:sectPr>
    <w:pgSz w:w="11906" w:h="16838"/>
    <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/>
  </w:sectPr></w:body>
</w:document>`),
    },
  ]);
}
