/** Sets the figures in a sentence ("+25%", "200+", "250M+") in bold, so they can be skimmed. */
export function Emph({ children }: { children: string }) {
  return children.split(/([+−-]?\d[\d,.]*[MK]?(?:%|\+))/).map((part, i) =>
    i % 2 ? (
      <strong key={i} className="font-semibold text-white">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}
