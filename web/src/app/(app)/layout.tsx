import type { ReactNode } from 'react';
import { SideMenu } from './side-menu';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <SideMenu />
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
    </div>
  );
}
