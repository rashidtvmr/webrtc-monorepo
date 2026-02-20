import { toast as sonnerToast } from "sonner";

type ToastType = "error" | "success" | "info" | "warning";

interface ToastOptions {
  description?: string;
}

function createToast(type: ToastType) {
  return (message: string, options?: ToastOptions) => {
    switch (type) {
      case "error":
        sonnerToast.error(message, {
          description: options?.description,
          duration: 5000,
        });
        break;
      case "success":
        sonnerToast.success(message, {
          description: options?.description,
          duration: 3000,
        });
        break;
      case "info":
        sonnerToast.info(message, {
          description: options?.description,
          duration: 3000,
        });
        break;
      case "warning":
        sonnerToast.warning(message, {
          description: options?.description,
          duration: 4000,
        });
        break;
    }
  };
}

export const toast = {
  error: createToast("error"),
  success: createToast("success"),
  info: createToast("info"),
  warning: createToast("warning"),
};
