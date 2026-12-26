const Toast = ({ toast }) => {
    if (!toast) return null;

    return (
        <div className="toast-container">
            <div className={toast.error ? "toast error" : "toast"}>
                <div>
                    <strong>{toast.title}</strong>
                    <span>{toast.message}</span>
                </div>
            </div>
        </div>
    );
};

export default Toast;