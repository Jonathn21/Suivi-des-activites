import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Trash2, AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface DeleteConfirmDialogProps {
  title: string;
  description: string;
  onConfirm: () => void;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  isLoading?: boolean;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "destructive" | "outline";
  size?: "default" | "sm" | "lg" | "icon";
}

const DeleteConfirmDialog = ({
  title,
  description,
  onConfirm,
  trigger,
  open,
  onOpenChange,
  isLoading = false,
  confirmText = "Supprimer",
  cancelText = "Annuler",
  variant = "destructive",
  size = "icon",
}: DeleteConfirmDialogProps) => {
  const isControlled = open !== undefined && onOpenChange !== undefined;

  const dialogContent = (
    <AlertDialogContent className="sm:max-w-md border-gray-200">
      <AlertDialogHeader>
        <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-r from-red-50 to-rose-50 rounded-full mb-4 mx-auto">
          <AlertTriangle className="h-6 w-6 text-red-500" />
        </div>
        <AlertDialogTitle className="text-center text-xl bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
          {title}
        </AlertDialogTitle>
        <AlertDialogDescription className="text-center text-base text-gray-600">
          {description}
        </AlertDialogDescription>
      </AlertDialogHeader>
      
      <div className="bg-gradient-to-r from-red-50/30 to-rose-50/30 rounded-lg p-4 mt-2 border border-red-100">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-gray-600">
            Cette action est irréversible. Les données supprimées ne pourront pas être récupérées.
          </p>
        </div>
      </div>

      <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-6">
        <AlertDialogCancel 
          disabled={isLoading}
          className="mt-0 border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
        >
          {cancelText}
        </AlertDialogCancel>
        <AlertDialogAction
          onClick={onConfirm}
          disabled={isLoading}
          className="bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Suppression...
            </>
          ) : (
            <>
              <Trash2 className="h-4 w-4" />
              {confirmText}
            </>
          )}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  );

  if (isControlled) {
    return (
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        {dialogContent}
      </AlertDialog>
    );
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {trigger || (
          <Button 
            variant={variant} 
            size={size}
            className={cn(
              size === "icon" && "h-9 w-9",
              variant === "destructive" && "bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md"
            )}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </AlertDialogTrigger>
      {dialogContent}
    </AlertDialog>
  );
};

export default DeleteConfirmDialog;