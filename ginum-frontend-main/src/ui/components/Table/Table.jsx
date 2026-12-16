import React, { forwardRef } from "react";

const Table = forwardRef(function Table(
  { className = "gl-table", ...props },
  ref
) {
  return (
    <table {...props} ref={ref} className={className} />
  );
});

export default Table;
