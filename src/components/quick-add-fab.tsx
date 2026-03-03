"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Plus, DollarSign, Receipt, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface QuickAddFabProps {
  onAddIncome: () => void;
  onAddExpense: () => void;
}

export function QuickAddFab({ onAddIncome, onAddExpense }: QuickAddFabProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-30 flex flex-col items-end gap-3"
    >
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Income button */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 400, damping: 25, delay: 0.05 }}
              className="flex items-center gap-2"
            >
              <span className="rounded-lg bg-popover px-2.5 py-1 text-sm font-medium shadow-md border">
                Income
              </span>
              <Button
                size="icon-lg"
                className="h-12 w-12 rounded-full shadow-md bg-green-600 hover:bg-green-700 text-white"
                onClick={() => {
                  setIsOpen(false);
                  onAddIncome();
                }}
              >
                <DollarSign className="h-5 w-5" />
              </Button>
            </motion.div>

            {/* Expense button */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="flex items-center gap-2"
            >
              <span className="rounded-lg bg-popover px-2.5 py-1 text-sm font-medium shadow-md border">
                Expense
              </span>
              <Button
                size="icon-lg"
                className="h-12 w-12 rounded-full shadow-md bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  setIsOpen(false);
                  onAddExpense();
                }}
              >
                <Receipt className="h-5 w-5" />
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main FAB button */}
      <Button
        size="icon-lg"
        className="h-14 w-14 rounded-full shadow-lg"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <motion.div
          animate={{ rotate: isOpen ? 135 : 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          {isOpen ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
        </motion.div>
      </Button>
    </div>
  );
}
