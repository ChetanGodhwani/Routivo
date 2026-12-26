import { useEffect, useRef } from "react";

const Modal = ({ open, onClose, children, wide }) => {
    const dialogRef = useRef(null);

    useEffect(() => {
        if (open) {
            dialogRef.current.showModal();
        } else {
            dialogRef.current.close();
        }
    }, [open]);

    // clicking the dark area outside the card closes it
    const handleClick = (e) => {
        if (e.target === dialogRef.current) {
            onClose();
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className={wide ? "modal modal-wide" : "modal"}
            onClose={onClose}
            onClick={handleClick}
        >
            {open && children}
        </dialog>
    );
};

export default Modal;