import React, { forwardRef } from "react";

const Dialog = forwardRef(function Dialog(props, ref) {
  return <dialog {...props} ref={ref} />;
});

export default Dialog;
