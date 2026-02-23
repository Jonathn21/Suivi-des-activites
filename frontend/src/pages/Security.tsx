
import React from "react";
import DashboardLayout from "@/components/DashboardLayout";
import SecuritySettings from "@/components/SecuritySettings";

const Security = () => {
  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto">
        <SecuritySettings />
      </div>
    </DashboardLayout>
  );
};

export default Security;
