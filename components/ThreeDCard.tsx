import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  children: React.ReactNode;
  className?: string;
}

const ThreeDCard: React.FC<Props> = ({ children, className = "" }) => {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className={`relative transition-all duration-300 rounded-xl overflow-hidden ${className}`}
    >
      <div className="h-full w-full">
        {children}
      </div>
    </motion.div>
  );
};

export default ThreeDCard;
