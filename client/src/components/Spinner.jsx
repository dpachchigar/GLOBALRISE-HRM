const Spinner = ({ full }) => (
  <div className={full ? "spinner-full" : "spinner-wrap"}>
    <div className="spinner" />
  </div>
);

export default Spinner;
