import React, { createContext, useContext, useMemo, useState } from "react";

interface CreateEventFlowResetContextValue {
  resetToken: number;
  resetCreateEventFlow: () => void;
}

const CreateEventFlowResetContext =
  createContext<CreateEventFlowResetContextValue | null>(null);

export function CreateEventFlowResetProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const [resetToken, setResetToken] = useState(0);

  const value = useMemo(
    () => ({
      resetToken,
      resetCreateEventFlow: () => setResetToken((current) => current + 1),
    }),
    [resetToken]
  );

  return (
    <CreateEventFlowResetContext.Provider value={value}>
      {children}
    </CreateEventFlowResetContext.Provider>
  );
}

export function useCreateEventFlowReset(): CreateEventFlowResetContextValue {
  const context = useContext(CreateEventFlowResetContext);

  if (!context) {
    throw new Error(
      "useCreateEventFlowReset must be used within CreateEventFlowResetProvider"
    );
  }

  return context;
}
