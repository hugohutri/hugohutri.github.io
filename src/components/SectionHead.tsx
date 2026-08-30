interface Props {
  index: string;
  label: string;
}

export function SectionHead({ index, label }: Props) {
  return (
    <header className="section-head" data-reveal="">
      <span className="section-head__idx">{index}</span>
      <span className="section-head__label">{label}</span>
      <span className="section-head__line" />
    </header>
  );
}
