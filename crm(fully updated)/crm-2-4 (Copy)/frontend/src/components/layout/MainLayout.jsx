import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function MainLayout({
  active, setActive, col, setCol, slimSidebar, leads,
  searchQ, setSearchQ, filteredLeads, totalCount, leadsLoading,
  showNotifs, setShowNotifs, notifs, backendUp,
  setShowAddLead, contactDetailLead, setSlimSidebar,
  contactListPanel,
  children
}) {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar
        active={active}
        setActive={k => {
          setActive(k)
          setSearchQ('')
          if (setContactDetailLead) setContactDetailLead(null)
          if (setSlimSidebar) setSlimSidebar(false)
        }}
        col={col}
        leads={leads}
        slim={slimSidebar && !col}
      />
      {contactListPanel}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        <Topbar
          searchQ={searchQ}
          setSearchQ={setSearchQ}
          filteredCount={filteredLeads.length}
          totalCount={totalCount}
          onAddLead={() => setShowAddLead(true)}
          notifs={notifs}
          showNotifs={showNotifs}
          setShowNotifs={setShowNotifs}
          col={col}
          setCol={setCol}
          backendUp={backendUp}
          onNavigate={setActive}
        />
        <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          {leadsLoading ? (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              height: '100%', gap: 16, color: '#6b7280'
            }}>
              <span style={{
                display: 'inline-block', width: 36, height: 36, border: '3px solid #e5e7eb',
                borderTopColor: '#6366F1', borderRadius: '50%', animation: 'spin .8s linear infinite'
              }} />
              <div style={{ fontSize: 14, fontWeight: 500 }}>Loading leads from MongoDB…</div>
            </div>
          ) : children}
        </div>
      </div>
    </div>
  )
}
