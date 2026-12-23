import { Fragment } from "react";

// A run of Latin text and numbers, such as "200 MP" or "f/1.4". Without isolation the
// right-to-left layout moves a leading number to the far end of the run.
const LATIN_RUN = /([A-Za-z0-9](?:[A-Za-z0-9 .,:/×+\-‑–″%&]*[A-Za-z0-9+″%])?)/;

export function SpecValue({ value }: { value: string }) {
  // A value with no Persian in it is one left-to-right phrase.
  if (!/[\u0600-\u06FF]/.test(value)) return <bdi dir="ltr">{value}</bdi>;

  return value.split(LATIN_RUN).map((part, index) =>
    index % 2 === 1 ? (
      <bdi key={index} dir="ltr">
        {part}
      </bdi>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}
