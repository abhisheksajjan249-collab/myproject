import PageHeader from "../components/PageHeader";
import DailySummary from "../components/intelligence/DailySummary";
import EmployeeSearch from "../components/intelligence/EmployeeSearch";
import PendingInsights from "../components/intelligence/PendingInsights";
import MonthlyReport from "../components/intelligence/MonthlyReport";

export default function Intelligence() {
  return (
    <div>
      <PageHeader
        title="AI HR Intelligence"
        subtitle="Live insights across your organization, powered by CodeOrigin Intelligence."
      />

      <div className="space-y-6">
        <DailySummary />
        <EmployeeSearch />
        <PendingInsights />
        <MonthlyReport />
      </div>
    </div>
  );
}
