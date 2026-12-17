import { useEffect } from "react";

const useLockBodyScroll = (isOpen) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    // Cleanup on component unmount or when isOpen changes
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);
};
 
export default useLockBodyScroll;     
  