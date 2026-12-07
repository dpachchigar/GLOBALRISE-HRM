const Pagination = ({ page, pages, total, onChange }) => {
  if (!pages || pages <= 1) return total ? <div className="pagination-info">{total} record(s)</div> : null;
  return (
    <div className="pagination">
      <span className="pagination-info">
        Page {page} of {pages} &middot; {total} records
      </span>
      <div>
        <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </button>
        <button className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
};

export default Pagination;
