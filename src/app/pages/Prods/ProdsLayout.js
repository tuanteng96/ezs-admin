import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { createContext, useContext, useEffect, useState } from 'react'
import { Outlet, useLocation, useParams } from 'react-router'
import { NavLink } from 'react-router-dom'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { AnimatePresence, m } from 'framer-motion'
import Text from 'react-texty'
import {
  BeakerIcon,
  CreditCardIcon,
  CurrencyDollarIcon,
  ShoppingBagIcon,
  SparklesIcon
} from '@heroicons/react/24/outline'

const ProdsContext = createContext()

const useProds = () => {
  return useContext(ProdsContext)
}

const getIcon = ID => {
  if (ID === 794) {
    return <ShoppingBagIcon className="w-5" />
  }
  if (ID === 795) {
    return <SparklesIcon className="w-5" />
  }
  if (ID === 10106) {
    return <CreditCardIcon className="w-5" />
  }
  if (ID === 890) {
    return <CurrencyDollarIcon className="w-5" />
  }
  if (ID === 3298) {
    return <BeakerIcon className="w-5" />
  }
  return <></>
}

function ProdsLayout() {
  const { updateLoadingContent, GlobalConfig } = useLayout()

  let { pathname } = useLocation()

  let { CateID, CateSubID } = useParams()

  let [MenuActive, setMenuActive] = useState(null)
  let [SubActive, setSubActive] = useState(null)
  let [expanded, setExpanded] = useState([])

  const { data } = useQuery({
    queryKey: ['ProdsThreeCate'],
    queryFn: async () => {
      let { data } = await ProdsAPI.getListCategory()
      let rs = []
      for (const property in data) {
        if (property !== 'NH' && data[property] && data[property].length > 0) {
          let obj = {
            ...data[property][0],
            children: data[property].filter((x, i) => i !== 0)
          }
          rs.push(obj)
        }
      }
      return rs
        ? rs
            .map(x => ({
              ...x,
              Title: x.NameFr === 'nvl' ? 'Nguyên vật liệu' : x.Title
            }))
            .map(x => ({
              ...x,
              label: x.Title,
              value: x.ID,
              children: x.children
                ? x.children.map(o => ({
                    ...o,
                    label: o.Title,
                    value: o.ID
                  }))
                : [],
              Icon: getIcon(x.ID)
            }))
        : []
    },
    onSuccess: () => {
      updateLoadingContent(false)
    }
  })

  useEffect(() => {
    if (data) {
      const cateId = Number(CateID)
      const cateSubId = CateSubID ? Number(CateSubID) : null
      const parent = data.find(x => x.ID === cateId) || null
      setMenuActive(parent)

      if (
        parent &&
        parent.children &&
        parent.children.length > 0 &&
        cateSubId
      ) {
        const sub = parent.children.find(x => x.ID === cateSubId) || null
        setSubActive(sub)
      } else {
        setSubActive(null)
      }
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, pathname])

  useEffect(() => {
    if (CateID) {
      setExpanded([Number(CateID)])
    }
  }, [CateID, pathname])

  return (
    <ProdsContext.Provider value={{ MenuActive, SubActive, Prods: data }}>
      <div className="flex h-full">
        <div className="relative h-full w-[240px] bg-white border-r border-[#eaeaea] flex flex-col">
          <div className="px-4 pr-4 overflow-auto grow scrollbar-thin scrollbar-thumb-gray-300">
            <div className="sticky top-0 -ml-0.5 pointer-events-none">
              {/* <div className="relative pt-4 bg-white pointer-events-auto">
                <div className="border-primary border font-number uppercase px-4 py-2.5 font-bold rounded text-sm">
                  Danh mục
                </div>
              </div> */}
              <div
                className="h-8 bg-gradient-to-b from-white to-transparent"
                style={{
                  height: 32,
                  background: 'linear-gradient(to bottom, #fff, transparent)'
                }}
              />
            </div>

            <div className="mb-6 last:mb-0">
              <div>
                <ul>
                  {data &&
                    data.map((item, index) => {
                      let isParentActive =
                        expanded.findIndex(x => x === item.ID) > -1
                      return (
                        <li className="mt-3 font-number first:mt-0" key={index}>
                          <NavLink
                            className={({ isActive }) =>
                              clsx(
                                'flex items-center text-sm font-semibold uppercase transition-all relative gap-2 rounded px-2.5 py-2.5',
                                isActive && 'text-primary bg-primarylight'
                              )
                            }
                            to={item.NameFr + `/${item.ID}`}
                          >
                            <div>{item.Icon}</div>
                            {item.Title}
                            {/* <div
                              onClick={e => {
                                e.stopPropagation()
                                e.preventDefault()

                                let index = expanded.findIndex(
                                  x => x === item.ID
                                )
                                if (index > -1) {
                                  setExpanded(prev =>
                                    prev.filter(x => x !== item.ID)
                                  )
                                } else {
                                  setExpanded(prev => [...prev, item.ID])
                                }
                              }}
                            >
                              <PlusIcon className="w-4" />
                            </div> */}
                          </NavLink>
                          <AnimatePresence initial={false}>
                            {isParentActive &&
                              item.children &&
                              item.children.length > 0 && (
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
                                  {item.children.map((sub, i) => (
                                    <li key={i}>
                                      <NavLink
                                        className={({ isActive }) =>
                                          clsx(
                                            'block pl-2 -ml-px text-sm group',
                                            isActive
                                              ? 'text-primary font-semibold'
                                              : 'text-[#334155]'
                                          )
                                        }
                                        to={
                                          item.NameFr + `/${item.ID}/${sub.ID}`
                                        }
                                      >
                                        {({ isActive }) => (
                                          <div
                                            className={clsx(
                                              'px-2.5 py-2 rounded transition-colors duration-200 ease-out group-hover:bg-primarylight group-hover:text-primary',
                                              isActive &&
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
                                              {sub?.Title}
                                            </Text>
                                          </div>
                                        )}
                                      </NavLink>
                                    </li>
                                  ))}
                                </m.ul>
                              )}
                          </AnimatePresence>
                        </li>
                      )
                    })}
                </ul>
              </div>
              {/* <div className="flex flex-col gap-1">
                {data &&
                  data.map((item, index) => (
                    <div key={index}>
                      <NavLink
                        className={({ isActive }) =>
                          clsx(
                            'block px-3.5 py-3 hover:bg-[#f6f6f6] text-[14px] rounded-lg transition-all',
                            isActive && 'bg-primarylight text-primary'
                          )
                        }
                        to={item.NameFr + `/${item.ID}`}
                      >
                        {item.Title}
                      </NavLink>
                    </div>
                  ))}
              </div> */}
            </div>
          </div>
          {GlobalConfig?.Admin?.giao_dien_prod_cu && (
            <div className="p-4">
              <div
                className="relative grid px-4 py-3 overflow-hidden text-sm font-medium text-white border rounded-lg shadow-lg group bg-slate-800 hover:bg-slate-900 border-white/10"
                onClick={() =>
                  (window.top.location.href =
                    '/admin/?mdl=home&act=prods#tab:sanpham')
                }
              >
                <div className="z-20 grid gap-1">
                  <p>Về giao diện cũ</p>
                  <p className="text-[0.8125rem] text-gray-300">
                    Quay lại bố cục giao diện trước đây.
                  </p>
                </div>
                <div className="absolute top-0 right-0 w-1/2 h-full overflow-hidden">
                  <div className="absolute z-10 w-full h-full bg-gradient-to-r from-slate-800 group-hover:from-slate-900" />
                  <svg
                    className="absolute -top-4 -right-12"
                    width={165}
                    height={96}
                    viewBox="0 0 165 96"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M93.0301 63.4105L93.0301 68.4739L93.0301 71.0057L93.0301 73.5374M93.0301 63.4105L98.1919 64.0006L118.345 66.3044C117.631 66.8832 116.863 67.5034 116.066 68.1028C106.209 75.5238 98.2194 77.4462 93.1673 73.6427C93.1209 73.6078 93.0752 73.5727 93.0301 73.5374M93.0301 63.4105C91.1447 65.8643 90.3565 68.0662 90.6924 69.9794C90.9258 71.3089 91.702 72.499 93.0301 73.5374M134.46 56.3822C134.54 52.8176 132.712 49.5452 128.943 46.7081C119.773 39.8039 107.225 41.5196 93.991 51.4832C85.6034 57.798 81.6091 63.8977 82.1263 69.2752M134.46 56.3822C134.347 61.4664 130.353 67.1449 122.574 73.0019C121.155 74.07 119.744 75.0435 118.345 75.9219C108.076 82.3698 98.4237 83.6975 90.6924 79.7446C89.6313 79.2021 88.6064 78.5601 87.6211 77.8183C84.2507 75.2809 82.4268 72.4 82.1263 69.2752M134.46 56.3822L134.462 62.5849C134.523 67.7552 130.527 73.5562 122.574 79.5439C109.312 89.5281 96.7642 91.2438 87.6211 84.3603C84.1199 81.7244 82.2875 78.7178 82.0982 75.4522L82.1263 69.2752M100.498 56.3823C99.6746 57.0024 98.9058 57.6225 98.1919 58.2013L106.218 59.132L123.507 61.1366C124.092 60.3785 124.571 59.6441 124.944 58.9349C125.631 57.6314 125.96 56.4127 125.932 55.287C125.89 53.6019 125.046 52.1251 123.397 50.8837C118.318 47.0595 110.328 48.982 100.498 56.3823Z"
                      stroke="#626973"
                      strokeWidth="0.5"
                    />
                    <path
                      d="M60.6665 50.0558L55.0653 45.8389M60.6665 50.0558L66.103 45.9629V42.1073M60.6665 50.0558V46.2002M55.0653 45.8389L47.2127 51.7508M55.0653 45.8389V41.9832M47.2127 51.7508L41.0624 47.1205L41.0624 43.2649M47.2127 51.7508V47.8952M41.0624 43.2649L48.915 37.3529L43.5884 33.3427L36.3673 27.9061L31.0681 23.9166M41.0624 43.2649L47.2127 47.8952M41.0624 43.2649L46.4059 39.2419L31.0681 27.7722L31.0681 23.9166M31.0681 23.9166L36.3673 19.9271L75.4382 9.48809L82.1651 14.5525M82.1651 14.5525L82.1652 18.4082L47.1721 27.7722M82.1651 14.5525L75.4382 16.3501L44.0277 24.7434L43.5884 25.0742L47.1721 27.7722M71.0452 29.8699L65.1145 25.4049L54.5711 33.3427L47.1721 27.7722M71.0452 29.8699L60.4469 37.849L66.103 42.1073M71.0452 29.8699V32.1251V33.7255L63.1771 39.9045L66.103 42.1073M66.103 42.1073L60.6665 46.2002M60.6665 46.2002L60.4469 46.0348L55.0653 41.9832M55.0653 41.9832L54.5711 42.3553L48.915 46.6136L47.2127 47.8952"
                      stroke="#626973"
                      strokeWidth="0.5"
                    />
                    <path
                      d="M79.8241 57.5565C79.813 56.0436 79.0577 54.543 77.5518 53.4092C74.4766 51.0941 69.3697 51.1354 66.2396 53.4919C64.5949 54.7302 63.7916 56.3851 63.8458 58.0128M79.8241 57.5565V57.6245M79.8241 57.5565C79.8243 57.5792 79.8243 57.6018 79.8241 57.6245M63.8458 58.0128C63.8948 59.4828 64.643 60.9305 66.1023 62.0291C69.1775 64.3443 74.3119 64.2823 77.4419 61.9258C79.0163 60.7405 79.8127 59.1787 79.8241 57.6245M63.8458 58.0128L63.8458 61.8684C63.8948 63.3384 64.643 64.7861 66.1023 65.8848C69.1775 68.2 74.3119 68.1379 77.4419 65.7814C79.0392 64.5789 79.8357 62.9888 79.8241 61.4121L79.8241 57.6245"
                      stroke="#626973"
                      strokeWidth="0.5"
                    />
                  </svg>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="flex-1 h-full min-w-0 bg-white">
          <Outlet />
        </div>
      </div>
    </ProdsContext.Provider>
  )
}

export { ProdsLayout, useProds }
