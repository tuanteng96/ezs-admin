import React from 'react'
import { NavLink } from 'react-router-dom'
import Text from 'react-texty'
import { AnimatePresence, m } from 'framer-motion'
import clsx from 'clsx'
import { useCashs } from '../CashsContext'

function SidebarCash(props) {
  let { TagCash, active, setActive } = useCashs()

  return (
    <div className="relative h-full w-[240px] bg-white border-r border-[#eaeaea] flex flex-col">
      <div className="px-4 pr-4 overflow-auto grow scrollbar-thin scrollbar-thumb-gray-300">
        <div className="sticky top-0 -ml-0.5 pointer-events-none">
          <div
            className="h-8 bg-gradient-to-b from-white to-transparent"
            style={{
              height: 32,
              background: 'linear-gradient(to bottom, #fff, transparent)'
            }}
          />
        </div>

        <div className="mb-6 last:mb-0">
          <ul>
            {TagCash &&
              TagCash.map((item, index) => {
                let hasActive = item.Title === active?.Title
                if (active?.Type === 'ALL') {
                  hasActive = item?.Type === 'ALL'
                } else if (!active?.Options) {
                  hasActive = item.Options?.some(k => k.ID === active?.ID)
                }

                return (
                  <li className="mt-3 font-number first:mt-0" key={index}>
                    <NavLink
                      onClick={() => {
                        setActive(item)
                      }}
                      className={clsx(
                        'flex items-center text-sm font-semibold uppercase transition-all relative gap-2 rounded px-2.5 py-2.5',
                        hasActive && 'text-primary bg-primarylight'
                      )}
                    >
                      <div>{item.Icon()}</div>
                      {item.Title}
                    </NavLink>
                    <AnimatePresence initial={false}>
                      {hasActive && item.Options && item.Options.length > 0 && (
                        <m.ul
                          className="mt-2 mb-4 space-y-1 relative after:absolute after:content-[''] after:top-0 after:left-5 after:w-[1px] after:h-full after:bg-[#f1f5f9] pl-6"
                          //className="space-y-px border-l border-l-[#f1f5f9] mb-4 mt-2"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.2,
                            ease: 'easeOut'
                          }}
                          style={{ overflow: 'hidden' }}
                        >
                          {item.Options.filter(x => !x?.hiddenSidebar).map(
                            (sub, i) => (
                              <li key={i}>
                                <NavLink
                                  className={clsx(
                                    'block pl-2 -ml-px text-sm group',
                                    sub?.ID === active?.ID
                                      ? 'text-primary font-semibold'
                                      : 'text-[#334155]'
                                  )}
                                  onClick={() => setActive(sub)}
                                >
                                  <div
                                    className={clsx(
                                      'px-2.5 py-2 rounded transition-colors duration-200 ease-out group-hover:bg-primarylight group-hover:text-primary',
                                      sub?.ID === active?.ID &&
                                        'bg-primarylight text-primary'
                                    )}
                                  >
                                    <Text
                                      tooltipMaxWidth={280}
                                      style={{
                                        display: 'block',
                                        maxWidth: '100%',
                                        overflow: 'hidden',
                                        whiteSpace: 'nowrap',
                                        textOverflow: 'ellipsis'
                                      }}
                                      placement="top"
                                    >
                                      {sub.label}
                                    </Text>
                                  </div>
                                </NavLink>
                              </li>
                            )
                          )}
                        </m.ul>
                      )}
                    </AnimatePresence>
                  </li>
                )
              })}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default SidebarCash
