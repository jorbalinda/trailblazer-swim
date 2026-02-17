import EffortCategoryEditor from './EffortCategoryEditor'
import YearManager from './YearManager'
import DataExportImport from './DataExportImport'

export default function SettingsPage() {
  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-[#00263E] mb-6">Settings</h1>

      <section className="mb-8">
        <h2 className="text-lg font-semibold text-gray-800 mb-1">Effort Categories</h2>
        <p className="text-sm text-gray-500 mb-4">
          Define the effort levels used in your workouts. Colors are used in charts and the workout builder.
        </p>
        <EffortCategoryEditor />
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold text-gray-800 mb-1">Season Years</h2>
        <p className="text-sm text-gray-500 mb-4">
          Manage your season years. The active year is shown by default in the Season Plan and Workout Builder.
        </p>
        <YearManager />
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold text-gray-800 mb-1">Data Management</h2>
        <p className="text-sm text-gray-500 mb-4">
          Export all your data as JSON for backup, or import from a previous export.
        </p>
        <DataExportImport />
      </section>
    </div>
  )
}
