// ─── Node Type Icons ─────────────────────────────────────────
import React from 'react';
import {
  Cpu,
  Brain,
  GitBranch,
  Zap,
  Users,
  ArrowDownToLine,
  ArrowUpFromLine,
  Shuffle,
  type LucideProps,
} from 'lucide-react';

const iconMap: Record<string, React.FC<LucideProps>> = {
  'tool-call': Cpu,
  'llm-inference': Brain,
  'decision': GitBranch,
  'action': Zap,
  'sub-agent': Users,
  'input': ArrowDownToLine,
  'output': ArrowUpFromLine,
  'transform': Shuffle,
};

interface NodeIconProps extends LucideProps {
  type: string;
}

export const NodeIcon: React.FC<NodeIconProps> = ({ type, ...props }) => {
  const Icon = iconMap[type] ?? Zap;
  return <Icon {...props} />;
};
