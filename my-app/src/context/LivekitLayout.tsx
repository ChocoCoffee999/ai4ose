// src/router/LiveKitLayout.tsx
import React from 'react';
import { Outlet } from 'react-router-dom';
import { LiveKitProvider } from '@/components/LiveKitContext';

export default function LiveKitLayout() {
  return (
    <LiveKitProvider>
      <Outlet />
    </LiveKitProvider>
  );
}
