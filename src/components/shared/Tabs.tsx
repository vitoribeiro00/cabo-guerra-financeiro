export interface TabItem {
  id: string
  label: string
}

interface TabsProps {
  tabs: TabItem[]
  activeId: string
  onChange: (id: string) => void
}

export function Tabs({ tabs, activeId, onChange }: TabsProps) {
  return (
    <div role="tablist" className="flex flex-wrap gap-2 rounded-xl border border-line-hairline bg-surface p-1.5">
      {tabs.map((tab) => {
        const isActive = tab.id === activeId
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              isActive ? 'bg-chart-1 text-white' : 'text-ink-secondary hover:bg-surface-2 hover:text-ink-primary'
            }`}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
