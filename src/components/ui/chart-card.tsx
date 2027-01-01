import type { ReactNode } from 'react';
import { Card, CardHeader } from './card';

export function ChartCard({
  title,
  description,
  action,
  children,
  className = '',
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`flex flex-col ${className}`}>
      <CardHeader title={title} description={description} action={action} />
      <div className="mt-4 flex-1">{children}</div>
    </Card>
  );
}
