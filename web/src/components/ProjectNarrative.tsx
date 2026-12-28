export function ProjectNarrative({ text }: { text: string }) {
  return text.split("\n\n").map((paragraph, index) => (
    <p key={index} className="[&_a]:text-cyan [&_a]:hover:underline"
      dangerouslySetInnerHTML={{ __html: paragraph.replace(
        /\[([^\]]+)\]\(#-([a-z0-9-]+)\)/g, '<a href="/projects/$2/">$1</a>'
      ) }} />
  ));
}
