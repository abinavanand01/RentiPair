import React from 'react';

const PASTEL_THEMES = {
  pink: {
    bg: '#FDF2F8',
    border: '#FBCFE8',
    dot: '#DB2777',
    pillBg: '#FCE7F3',
    pillColor: '#9D174D'
  },
  peach: {
    bg: '#FFF7ED',
    border: '#FED7AA',
    dot: '#EA580C',
    pillBg: '#FFEDD5',
    pillColor: '#9A3412'
  },
  cyan: {
    bg: '#ECFEFF',
    border: '#A5F3FC',
    dot: '#0891B2',
    pillBg: '#CFFAFE',
    pillColor: '#155E75'
  },
  lavender: {
    bg: '#F5F3FF',
    border: '#DDD6FE',
    dot: '#7C3AED',
    pillBg: '#EDE9FE',
    pillColor: '#5B21B6'
  }
};

/**
 * Shared SaaS Pastel Kanban Board
 * Supports 4 columns with horizontal scrolling on smaller screens and zero page-level overflow.
 */
export default function KanbanBoard({ columns = [] }) {
  return (
    <div style={{ width: '100%', overflowX: 'auto', paddingBottom: '6px' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(260px, 1fr))`,
        gap: '16px',
        minWidth: columns.length >= 4 ? '1040px' : 'auto'
      }}>
        {columns.map(col => {
          const theme = PASTEL_THEMES[col.tone] || PASTEL_THEMES.pink;
          const items = col.items || [];

          return (
            <div
              key={col.id}
              style={{
                background: theme.bg,
                border: `1px solid ${theme.border}`,
                borderRadius: '16px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                minHeight: '340px'
              }}
            >
              {/* Column Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '2px 4px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    background: theme.dot,
                    flexShrink: 0
                  }} />
                  <span style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#1E293B',
                    letterSpacing: '-0.01em'
                  }}>
                    {col.title}
                  </span>
                </div>
                <span style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: theme.pillBg,
                  color: theme.pillColor
                }}>
                  {items.length}
                </span>
              </div>

              {/* Cards */}
              {items.length === 0 ? (
                <div style={{
                  background: 'rgba(255, 255, 255, 0.72)',
                  border: '1px dashed #CBD5E1',
                  borderRadius: '12px',
                  padding: '24px 14px',
                  textAlign: 'center',
                  color: '#64748B',
                  fontSize: '12.5px',
                  marginTop: '4px'
                }}>
                  <div style={{ marginBottom: col.emptyAction ? '10px' : 0 }}>
                    {col.emptyText || 'No items in this stage'}
                  </div>
                  {col.emptyAction && (
                    <button
                      type="button"
                      onClick={col.emptyAction.onClick}
                      className="btn btn-outline btn-sm"
                      style={{ background: '#FFFFFF' }}
                    >
                      {col.emptyAction.label}
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {items.map(card => (
                    <div
                      key={card.key}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '14px',
                        padding: '14px',
                        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                      }}
                    >
                      {/* Top Badge & Meta */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: card.badgeBg || theme.pillBg,
                          color: card.badgeColor || theme.pillColor
                        }}>
                          {card.badge}
                        </span>
                        {card.metaRight && (
                          <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500 }}>
                            {card.metaRight}
                          </span>
                        )}
                      </div>

                      {/* Media + Title */}
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                        {card.media}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontSize: '14px',
                            fontWeight: 700,
                            color: '#1E293B',
                            lineHeight: 1.3,
                            marginBottom: '3px'
                          }}>
                            {card.title}
                          </div>
                          {card.subtitle && (
                            <div style={{ fontSize: '12px', color: '#64748B', lineHeight: 1.4 }}>
                              {card.subtitle}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Footer Meta & Actions */}
                      {(card.footerLeft || card.actions) && (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          flexWrap: 'wrap',
                          paddingTop: '8px',
                          borderTop: '1px solid #F1F5F9'
                        }}>
                          {card.footerLeft && (
                            <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500 }}>
                              {card.footerLeft}
                            </div>
                          )}
                          {card.actions && (
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginLeft: 'auto' }}>
                              {card.actions}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
