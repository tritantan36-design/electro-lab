/** Display existing curve metadata only; never recomputes a calibration. */
export function CurveSummary({ description }: { description: string }) {
  const [equation, rSquared] = description.split(" · R² ");
  return (
    <>
      <strong className="curve-equation" title={equation}>{equation}</strong>
      {rSquared !== undefined ? <small className="curve-r-squared">R² = {rSquared}</small> : null}
    </>
  );
}
