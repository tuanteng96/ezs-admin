import React, { useCallback, useEffect, useRef, useState } from 'react'
import Swal from 'sweetalert2'
import { Input } from 'src/_ezs/partials/forms'
import JsonEditor from './JsonEditor'
import {
  hydrateKeyNotes,
  deleteKeyAtPath,
  deleteKeyNotes,
  renameKeyAtPath,
  renameKeyNotes,
  serializeKeyNotes,
  updateAtPath
} from './jsonTree'
import {
  CheckCircleIcon,
  CodeBracketIcon,
  MagnifyingGlassIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import {
  buttonClass,
  enabledClass,
  mutedClass,
  previewClass,
  previewTitleClass
} from './styleClasses'

const initialConfiguration = {
  StocksNotBook: '',
  Stocksclassactive: '',
  vong_quay_may_man: true,
  APP: {
    khong_thay_doi_cs: false,
    quy_dinh_aff: '1623',
    ForgotSMS: true,
    cam_mua_hang: false,
    ProdAddMax: [
      {
        ID: 20488,
        Qty: 2,
        DaysCreated: 30
      }
    ],
    DisabledEditBirth: false,
    AverageMilk: 200,
    isGender: false,
    isGenderRequired: false,
    hiddenOrder: false,
    Name: 'Cser Beauty',
    Version: 2,
    accuracy: 100,
    v2Login: false,
    Firebase: {
      apiKey: 'AIzaSyBOuJ19sg_yuRvrNZ5wo6rW8uGylsnVkws',
      authDomain: 'cser-d0ce7.firebaseapp.com',
      databaseURL: 'https://cser-d0ce7.firebaseio.com',
      projectId: 'cser-d0ce7',
      storageBucket: 'cser-d0ce7.appspot.com',
      messagingSenderId: '1087460686681',
      appId: '1:1087460686681:web:5ecbbb8bcd5596faf3aa48'
    },
    Prom: {
      NotiMp3Push: true
    },
    Home: {
      SliderFull: false
    },
    an_chi_duong: true,
    Booking: {
      TimeOpen: {
        hour: '08',
        minute: '00',
        second: '00'
      },
      TimeClose: {
        hour: '22',
        minute: '00',
        second: '00'
      },
      TimeNext: 15,
      AtHome: false,
      hideNoteTime: true
    },
    Working: {
      TimeOpen: '08:00:00',
      TimeClose: '22:00:00'
    },
    Prod: {
      IsDetailOriginal: true,
      AppMuaHang: 0,
      SL: '',
      ShowTags: false
    },
    Services: {
      PriceCardHide: false,
      HideButtonOrder: false,
      isEndDate: true,
      EnableImageHistoryService: true
    },
    ReviewIpad: {
      ShowNote: false
    },
    User: {
      IsDelete: true
    },
    Staff: {
      hideHistoryMember: false,
      hidePhoneMember: true,
      hideAddressMember: true,
      hideWalletCard: false
    },
    Login: {
      Background: ''
    },
    Css: {
      '--ezs-color': '#ff898d',
      '--ezs-logincolor': '#ff898d',
      '--ezs-color-gradient': '#fd434a',
      '--ezs-color-voucher': '#ff8989'
    },
    ColorRandom: ['#ff898d', '#ff898d'],
    IconsRandom: [
      '/admincp/images/1.png',
      '/admincp/images/2.png',
      '/admincp/images/3.png'
    ],
    UIBase: false,
    DeviceCheck: false,
    OnlyStaff: false,
    SL_khach: true,
    isSell: false,
    notFilterVoucher: true,
    isRateNote: true,
    isRateNotetickchon: true,
    isIconSocial: false,
    ByProvince: false,
    isTimekeepingHour: true,
    TimekeepingHourName: 'Tăng ca Off',
    isNotFechToken: true,
    OutUser: false,
    isMulti: false,
    isMultiConfig: {
      select: true,
      logo: {
        with: 200,
        url: 'https://insonnguyen.vn/wp-content/uploads/2025/01/logo-spa-sang-chanh-1-1.png'
      },
      stocks: [
        {
          Title: 'Cser Beauty Hà Nội',
          Address: [
            'Đội 8 Vĩnh Trung, Đại Áng, Thanh Trì, Hà Nội',
            '69 Hoa Lan, phường 2, quận Phú Nhuận'
          ],
          Domain: 'https://cserbeauty.com'
        },
        {
          Title: 'Cser Beauty Hồ Chí Minh',
          Address: [
            'Đội 8 Vĩnh Trung, Đại Áng, Thanh Trì, Hà Nội',
            '69 Hoa Lan, phường 2, quận Phú Nhuận'
          ],
          Domain: 'https://ezs.vn'
        }
      ]
    },
    isHotCenter: false,
    ScheduledMinutes: 60,
    FirebaseOTPHidden: false,
    ContactPrice: true,
    isPolicy: true
  },
  Admin: {
    lop_hoc_pt_luong_hv_diem_danh: false,
    khachhang_nhieusale: true,
    ko_chuyen_2359: true,
    admin_ko_check_no: true,
    pos_tinh_phi_trong: false,
    Ton_kho_hien_cs_tong: false,
    quy_doi_diem_thuong: false,
    xuat_hoa_don_3_loai: false,
    isMultipleMembersBook: true,
    voucherSkip2: 1,
    newpos: true,
    newpos_an_nut: true,
    isRootNail: true,
    hien_doi_diem: false,
    tagorder_show: true,
    order_ImportCode: false,
    Chamcong_Coso_tong: true,
    show_nvl_after_prodcode: false,
    hien_thi_thong_tin_box_search: true,
    tu_dong_tich_cho_phep_khach_xem_ghi_chu: true,
    lop_hoc_an_ngay_du_kien: true,
    PosCalendarHideTruncate: true,
    hideEndBookCalendar: false,
    Hoahongdsnew: true,
    ppcd: 'Phụ phí chuyển đổi dịch vụ',
    LstOrderDetail: false,
    BookAddMore: false,
    isPriceExclVAT: false,
    ghi_chu_lich_trinh: false,
    khong_sua_tip: false,
    bat_may_quet_the: false,
    Feedbackpro: false,
    an_sap_len_cap: false,
    machinhanh: true,
    voucher_got: true,
    voucher_got_name: 'GOTIT',
    voucher_urbox: true,
    voucher_urbox_name: 'URBOX',
    queen_chinhsachluongchitiet: true,
    chuyennhuong_khacdiem: 'phí chuyển nhượng',
    chiphikhacbangluong: 'Phí gửi xe',
    chinhsachluongchitiet: true,
    chinhsachluongchitiet_partime: true,
    Nola_chinhsachluongchitiet: false,
    bang_luong_nang_cao: true,
    an_cai_dai_dinh_vi: true,
    print_bc_ds: true,
    print_ie: 's.ProdCode',
    cai_dat_sl_khach: true,
    byAdminExcel: false,
    khachdenmuahangluon: false,
    roster_nv_dv: false,
    nvl_cho_dich_vu: 'nvl,san_pham',
    dk_footer_in: false,
    tai_xuong_hoa_don: false,
    MasExportExcel: true,
    dinh_dang_ma_don_nhap_xuat_kho:
      '{IE.Type}-{Stock.TitleSEO}-{ENV.Now,formatd,yyMM}-',
    don_hang_tich_diem: 'cpayed',
    tich_diem_khong_thetien: false,
    benlam: 60,
    kiemsoat_trahang: false,
    roster: true,
    roster_phep: 'AL,SL',
    thong_tin_pos: true,
    lich_su_cham_soc_pos: false,
    pos_show_note: false,
    hoanthanhdv_khongsinh_membernoti: true,
    cai_dat_phi: {
      sp_loai_bo: '22045,22046,22047',
      visible: true,
      an_tinh_hs_ds: true,
      TIP: {
        ProdID: '22045',
        ProdTitle: 'TIP'
      },
      PHIDICHVU: {
        ProdID: '22047',
        ProdTitle: 'Phí dịch vụ',
        Value: '8',
        Type: 'dich_vu',
        donhang_type: [0, 1, 2, 3, 4],
        donhang_price: 'GG',
        max: 100000
      },
      PHIQUETTHE: {
        ProdID: '22046',
        ProdTitle: 'Phí quẹt thẻ',
        Value: '3.5'
      }
    },
    otp_kh: true,
    an_nap_vi: false,
    kiemsoat_thuchi: true,
    kpi_ngay: true,
    SettingBookOnline: true,
    SettingBookOnlineMinutes: 15,
    SettingBookOnlineExpectedMinutes: 60,
    hoa_hong_an_gia: false,
    lop_hoc_pt_only: false,
    lop_hoc_pt: true,
    lop_hoc_pt_only_checkin: false,
    lop_hoc_pt_reset_enddate: false,
    lop_hoc_pt_phut: 0,
    pt_huy_lich_phut: 0,
    ten_nhom_hlv: 'Huấn luyện viên',
    lop_hoc_diem: 10,
    TextToSpeech: 'google',
    PosStatus: ['KHACH_DEN'],
    PosStatusHidden: ['XAC_NHAN_TU_DONG'],
    PosActiveCalendar: '',
    PosCalendarSlotHeight: '55px',
    isQrAdmin: true,
    tang_them_xoa_buoi: false,
    phu_cap_ngay_cong: 0.9,
    phu_cap_ngay_cong2: 0.5,
    os_4_chi_tiet: false,
    sua_ngay_cong: false,
    showCalcSalaryAt: false,
    Tips: '10000,20000,50000,100000,200000,400000',
    isRooms: true,
    isRooms_nang_cao: false,
    isAdminBooks: true,
    Pos_quan_ly: {
      thanh_toan_dh: {
        thanh_toan_vi_tt_am: false
      },
      su_dung_dich_vu: {
        cho_phep_no: false
      },
      napvi: {
        napvi_khong_thu_tien: true
      },
      giao_ca_canh_bao_check_in: false,
      kiem_tra_dk_xoa_phu_phi_don_hang: false,
      buoi_dv_khong_chon_phu_phi: false,
      lam_tron_tien: 1,
      giao_ca_thao_tac: 'Giao ca nhân viên'
    },
    chi_tiet_cong: false,
    san_pham_chuyen_doi_don_vi: false,
    the_dich_vu_phuong_thuc_tinh_cost: 2,
    KPT_Max_Type: 10,
    PrintToStockID: true,
    tim_kiem_khac_diem_chinh_xac: false,
    cho_phep_tim_khac_diem: true,
    dat_lich_nhan_vien: 0,
    dat_lich_nhan_vien_sao: 0,
    chuyen_doi_kh_cu: true,
    AmountExport: 20000,
    an_xoa_don_hang: true,
    cam_chinh_gia: false,
    thuong_ds_nang_cao: false,
    thuong_ds_theo_loai: false,
    the_tien_nang_cao: true,
    ks_chuyen_ngay: false,
    yeu_cau_giao_nhan_vien_dich_vu: false,
    cau_hinh_cong_ca: true,
    nv_le_tan_an_tao_the_cu: true,
    check_in_mobile: false,
    kpi2: true,
    text_dat_lich:
      'Quý khách vui lòng chờ đợi, chúng tôi sẽ kiểm tra lịch cửa hàng và phản hồi thông tin sớm nhất.Trong trường hợp bạn muốn đến ngay, vui lòng liên hệ hotline',
    kpiSuccess: 'Đặt lịch thành công',
    kpiCancelFinish: 'Khách không đến',
    kpiFinish: 'Khách đến',
    kpiCancel: 'Khách hủy',
    hoa_hong_tu_van: 'Hoa hồng tư vấn',
    hoa_hong_tu_van_khm: 'Hoa hồng tư vấn khách mới',
    hoa_hong_tu_van_tu_set: true,
    kpiSortColumn: [
      {
        key: 'index',
        order: 0,
        isvisible: false
      },
      {
        key: 'FullName',
        order: 1,
        isvisible: false
      },
      {
        key: 'CreateDate',
        order: 2,
        isvisible: false
      },
      {
        key: 'ByStock.Title',
        order: 3,
        isvisible: false
      },
      {
        key: 'Staffs',
        order: 4,
        isvisible: false
      },
      {
        key: 'TeleTags',
        order: 5,
        isvisible: false
      },
      {
        key: 'TopTele',
        order: 6,
        isvisible: false
      },
      {
        key: 'TeleNote',
        order: 7,
        isvisible: false
      },
      {
        key: 'action',
        order: 100,
        isvisible: false
      }
    ],
    hoa_hong_tu_van_ktv_an: false,
    checkout_time: '08:00;09:00',
    checkout_time_checkin: '08:00;09:00',
    extrasalary: false,
    hoan_thanh_ca_trong_phien: false,
    khong_co_kho: true,
    cam_sua_luong_tour: false,
    hoa_hong_dac_biet: false,
    whitelabel: '',
    gioi_thieu_khach_moi: true,
    chinh_sua_thanh_toan: true,
    checkout_nhanh: true,
    buoi_dich_vu_chon_ngay_nhanh: false,
    minbookdate: 'now',
    khoahocinfo: true,
    chinh_sua_don_hang: false,
    maff: true,
    OTP_USER: false,
    thanh_toan_het_in: true,
    MemberAutoUpGroup: true,
    Cap_nhat_cong_no_khach_hang: true,
    ClientCreateNoti: true,
    admin_chinh_sua_thong_tin: false,
    chi_admin_chinh_sua_khach_hang: 'Birth',
    thong_tin_bat_buoc_nhap_them_khach_hang:
      'FullName,MobilePhone,Gender,Source',
    cam_sua_khi_co_du_lieu: 'HandCardID,Source,GovID',
    cam_sua: 'IsKeepGroup,Email',
    vat: true,
    hddt: {
      SenderName: 'Bán cho người tiêu dùng'
    },
    valid_phone: false,
    nv_phu_trach_la_telesale: true,
    Chinh_sua_don_hang_da_thanh_toan: false,
    Khong_cho_xoa_sp_don_hang: false,
    thanh_toan_moi_cho_in: true,
    ngay_het_han_dich_vu_theo_solg_mua: true,
    chinh_gia_0_dong_mua_hang: false,
    so_luong_nv_buoi_dv: 10,
    TransactionOTP: false,
    TransactionOTPTimeout: 3,
    TU_DONG_NHAC_HET_GIO_DICH_VU_PHUT: 5,
    volume_audio_service: 0.8,
    CHINH_SUA_TT_KH_CHINH_SUA_DON_HANG: false,
    CHINH_SUA_TT_KH_AN: '',
    ProdsNail: [
      {
        ProdID: '33586',
        IDFees: [32707]
      }
    ],
    toi_uu_bang_lich: true,
    dat_lich_hien_dv_an: false,
    osmode: 'Không tải lại khi giao/hoàn thành buổi',
    isSkipVATbutton: false,
    isSkipVAT: false,
    isSkipVAT_hoahong_doanhso: false,
    isSkipVAT_luongtour: false,
    Baocao_haoman: true
  },
  SideMenu: {
    add: {
      'Kế toán / HCNS': {
        'KPI doanh số': {
          href: '?mdl20=user2&act20=kpi2config',
          $index: 1
        }
      }
    },
    remove: ['?mdl20=user2&act20=userrevenue']
  },
  ZALO: {
    or: 'user',
    type: 'oa',
    VisibleCheckOutSDK: false,
    ID: '52576634589693766'
  },
  SMSOTP: false,
  SMSOTP_TYPE: 'zalo',
  IPAD: {
    isAutoStar: false,
    openRating: false,
    an_danh_gia_check: false,
    Items: [
      {
        value: 1,
        desc: 'Rất không hài lòng',
        feedbacks: [
          'Thất vọng về thái độ phục vụ của nhân viên',
          'Chất lượng dịch vụ kém',
          'Trang thiết bị nghèo nàn lạc hậu',
          'Không gian và lối kiến trúc mờ nhạt, không ấn tượng',
          'Chất lượng vệ sinh không đạt yêu cầu'
        ],
        feedSelected: [],
        image: ''
      },
      {
        value: 2,
        desc: 'Chưa được tốt',
        feedbacks: [
          'Thất vọng về thái độ phục vụ của nhân viên',
          'Chất lượng dịch vụ kém',
          'Trang thiết bị nghèo nàn lạc hậu',
          'Không gian và lối kiến trúc mờ nhạt, không ấn tượng',
          'Chất lượng vệ sinh không đạt yêu cầu'
        ],
        feedSelected: [],
        image: ''
      },
      {
        value: 3,
        desc: 'Bình thường',
        feedbacks: [
          'Thái độ phục vụ của nhân viên không thân thiện',
          'Chất lượng dịch vụ ở mức trung bình',
          'Trang thiết bị chưa đạt chuẩn',
          'Không gian chưa đủ ấn tượng',
          'Chất lượng vệ sinh chưa tốt'
        ],
        feedSelected: [],
        image: ''
      },
      {
        value: 4,
        desc: 'Gần như hoàn hảo',
        feedbacks: [
          'Nhân viên phục vụ thân thiện',
          'Trang thiết bị hiện đại',
          'Thời gian chờ phục vụ hơi lâu',
          'Trang thiết bị hiện đại',
          'Không gian đẹp, tạo cảm giác thoải mái'
        ],
        feedSelected: [],
        image: ''
      },
      {
        value: 5,
        desc: 'Hoàn hảo',
        feedbacks: [
          'Thái độ nhân viên rất tốt',
          'Rất hài lòng về chất lượng dịch vụ',
          'Phục vụ khách hàng siêu nhanh không phải chờ đợi',
          'Không gian thoáng đẹp, kiến trúc thu hút',
          'Rất hài lòng và sẽ quay trở lại cùng bạn bè'
        ],
        feedSelected: [],
        image: ''
      }
    ]
  },
  Print: {
    methodBanks: 'xxxx',
    einvoice: true,
    isQRPay: true,
    isToPayQRPay: false,
    ischuyenkhoan: true,
    isSource: false,
    is_so_du_vi: true,
    is_so_du_thetien: true,
    isInfoQrNamePhone: false,
    hiddenCombos: true,
    QrPayToStocks: [
      {
        StockID: 12702,
        STK: '2024241286'
      },
      {
        StockID: 12703,
        STK: '0451001970159'
      }
    ]
  },
  UIVersion: 2,
  BASICAPPIDEZS: true,
  EZSIDVersion: 1,
  IDS: {
    isDeviceIdValid: false
  },
  Timekeeping: {
    Version: ''
  },
  plugin: {
    smsCallbackCallout: '/admincp/plugin/fwf_amount_alert.aspx'
  },
  DOMAIN_GOBEAUTY: 'https://gobeauty.ezs.vn',
  debug: false
}

const emptyKeyNotes = []

function ConfigurationGlobal({
  initialValues = initialConfiguration,
  initialKeyNotes = emptyKeyNotes
}) {
  const [configuration, setConfiguration] = useState(initialValues)
  const [showJson, setShowJson] = useState(true)
  const [notes, setNotes] = useState(() => hydrateKeyNotes(initialKeyNotes))
  const [editorVersion, setEditorVersion] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [search, setSearch] = useState('')
  const [editingKey, setEditingKey] = useState(null)
  const editorRef = useRef(null)
  const searchBarRef = useRef(null)
  const [matchIndex, setMatchIndex] = useState(0)
  const [matchCount, setMatchCount] = useState(0)
  const scrollToMatch = useCallback(index => {
    const matches = editorRef.current?.querySelectorAll(
      '[data-search-match="true"]'
    )
    if (!matches?.length) return
    const nextIndex = (index + matches.length) % matches.length
    const target = matches[nextIndex]
    let group = target.closest('details')
    while (group) {
      group.open = true
      group = group.parentElement.closest('details')
    }
    const scrollTarget =
      target.querySelector(':scope > details > summary') || target
    scrollTarget.scrollIntoView?.({
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'center'
    })
    setMatchIndex(nextIndex)
  }, [])
  const clearSearch = () => {
    setSearch('')
    searchBarRef.current?.querySelector('input')?.focus()
  }
  useEffect(() => {
    const matches = editorRef.current?.querySelectorAll(
      '[data-search-match="true"]'
    )
    setMatchCount(matches?.length || 0)
    setMatchIndex(0)
    scrollToMatch(0)
  }, [search, notes, editorVersion, scrollToMatch])
  const output = JSON.stringify(configuration, null, 2)

  // Hydrate both parts when GET data arrives, including numeric input drafts.
  useEffect(() => {
    setConfiguration(initialValues)
    setNotes(hydrateKeyNotes(initialKeyNotes))
    setEditorVersion(current => current + 1)
    setSubmitted(false)
    setEditingKey(null)
  }, [initialValues, initialKeyNotes])

  const onUpdate = useCallback((path, update, newNote) => {
    setConfiguration(current => updateAtPath(current, path, update))
    if (newNote) {
      setNotes(current => {
        const next = { ...current }
        const id = JSON.stringify(newNote.path)
        if (newNote.text.trim() || newNote.description.trim())
          next[id] = { text: newNote.text, description: newNote.description }
        else delete next[id]
        return next
      })
    }
    setSubmitted(false)
  }, [])

  const onRename = (path, newName, newNote, description) => {
    const next = renameKeyAtPath(configuration, path, newName)
    setConfiguration(next)
    setNotes(current => {
      const nextNotes = renameKeyNotes(current, path, newName)
      const id = JSON.stringify([...path.slice(0, -1), newName])
      if (newNote.trim() || description.trim())
        nextNotes[id] = { text: newNote, description }
      else delete nextNotes[id]
      return nextNotes
    })
    setSubmitted(false)
  }

  const onDelete = async path => {
    const result = await Swal.fire({
      title: 'Xóa key này?',
      text: `Bạn có chắc chắn muốn xóa key "${
        path[path.length - 1]
      }"? Các key con, tên hiển thị và mô tả liên quan cũng sẽ bị xóa.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      reverseButtons: true,
      focusCancel: true,
      customClass: { confirmButton: '!bg-danger' }
    })
    if (!result.isConfirmed) return
    setEditingKey(null)
    setConfiguration(current => deleteKeyAtPath(current, path))
    setNotes(current => deleteKeyNotes(current, path))
    setSubmitted(false)
  }

  const submit = event => {
    event.preventDefault()
    console.log({
      configuration: JSON.parse(output),
      keyNotes: serializeKeyNotes(notes)
    })
    setSubmitted(true)
  }

  return (
    <div className="font-number h-full overflow-auto bg-[var(--ezs-body-bg,#f5f8fa)] text-[color:var(--config-text)] [--config-surface:#fff] [--config-subtle:#f8fafc] [--config-border:#e5eaf0] [--config-text:#263347] [--config-muted:#64748b] [--config-accent:#187de4] [--config-tint:#edf5ff] dark:[--config-surface:#1b1b29] dark:[--config-subtle:#222233] dark:[--config-border:#36364b] dark:[--config-text:#e2e8f0] dark:[--config-muted:#a4aec0] dark:[--config-accent:#79b8ff] dark:[--config-tint:#24354e]">
      <form
        className="mx-auto max-w-[1440px] p-7 [@media(max-width:640px)]:px-3 [@media(max-width:640px)]:py-4"
        onSubmit={submit}
        noValidate
      >
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-start gap-4">
            <div>
              <div className="text-3xl font-bold dark:text-white">
                Cài đặt hệ thống
              </div>
              <div className="mt-1.5">
                Chỉnh giá trị, mở từng nhóm và thêm key ở bất kỳ cấp nào.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 [@media(max-width:640px)]:w-full [@media(max-width:640px)]:[&>button]:flex-1">
            <button
              type="button"
              className={buttonClass}
              aria-expanded={showJson}
              aria-controls="configuration-json"
              onClick={() => {
                setShowJson(current => !current)
              }}
            >
              <CodeBracketIcon aria-hidden="true" />
              {showJson ? 'Ẩn JSON' : 'Xem JSON'}
            </button>
          </div>
        </header>
        <div
          ref={searchBarRef}
          className="sticky top-2 z-[3] mb-5 rounded-xl border border-[color:var(--config-border)] bg-[var(--config-surface)] p-3 shadow-[0_4px_16px_rgba(24,28,50,0.06)] sm:p-4"
        >
          <label
            htmlFor="configuration-search"
            className="block mb-2 text-sm font-semibold"
          >
            Tìm nhanh trong cấu hình
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 min-w-0">
              <MagnifyingGlassIcon
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 z-[1] h-5 w-5 -translate-y-1/2 text-[color:var(--config-muted)]"
              />
              <Input
                id="configuration-search"
                wrapClass="w-full"
                className="pl-11 pr-12 [&::-webkit-search-cancel-button]:appearance-none"
                type="search"
                aria-label="Tìm theo Key Name hoặc tên hiển thị"
                aria-describedby="configuration-search-hint"
                placeholder="Nhập Key Name hoặc tên hiển thị…"
                value={search}
                onChange={event => setSearch(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    scrollToMatch(matchIndex + (event.shiftKey ? -1 : 1))
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault()
                    clearSearch()
                  }
                }}
              />
              {search && (
                <button
                  type="button"
                  aria-label="Xóa từ khóa tìm kiếm"
                  title="Xóa từ khóa (Esc)"
                  className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[color:var(--config-muted)] hover:text-[color:var(--config-accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--config-accent)]"
                  onClick={clearSearch}
                >
                  <XMarkIcon aria-hidden="true" className="w-5 h-5" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between gap-3 shrink-0 sm:justify-start">
              <span
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className={`min-w-[90px] text-[13px] tabular-nums ${
                  matchCount
                    ? 'font-medium text-[color:var(--config-text)]'
                    : 'text-[color:var(--config-muted)]'
                }`}
              >
                {search.trim()
                  ? matchCount
                    ? `${matchIndex + 1} / ${matchCount} kết quả`
                    : 'Không có kết quả'
                  : 'Chưa có từ khóa'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={`${buttonClass} disabled:cursor-not-allowed disabled:opacity-40`}
                  disabled={matchCount < 2}
                  title="Kết quả trước (Shift + Enter)"
                  onClick={() => scrollToMatch(matchIndex - 1)}
                >
                  <ChevronUpIcon aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Trước</span>
                </button>
                <button
                  type="button"
                  className={`${buttonClass} disabled:cursor-not-allowed disabled:opacity-40`}
                  disabled={matchCount < 2}
                  title="Kết quả tiếp (Enter)"
                  onClick={() => scrollToMatch(matchIndex + 1)}
                >
                  <ChevronDownIcon aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Tiếp</span>
                </button>
              </div>
            </div>
          </div>
          <p
            id="configuration-search-hint"
            className="mt-2 text-xs leading-5 text-[color:var(--config-muted)]"
          >
            {search.trim() && !matchCount ? (
              'Không tìm thấy key phù hợp. Thử từ khóa ngắn hơn hoặc tìm theo tên key.'
            ) : (
              <>
                Cuộn đến key khớp và tô vàng từ khóa.
                <span className="hidden sm:inline">
                  {' '}
                  Enter: tiếp · Shift + Enter: trước · Esc: xóa.
                </span>
              </>
            )}
          </p>
        </div>
        <div
          className={`grid items-start gap-5 ${
            showJson
              ? '[@media(min-width:1100px)]:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]'
              : ''
          }`}
        >
          <section
            ref={editorRef}
            className="min-w-0"
            aria-label="Chỉnh sửa cấu hình"
          >
            <JsonEditor
              key={editorVersion}
              value={configuration}
              notes={notes}
              search={search}
              editingKey={editingKey}
              setEditingKey={setEditingKey}
              onUpdate={onUpdate}
              onRename={onRename}
              onDelete={onDelete}
            />
          </section>
          {showJson && (
            <aside id="configuration-json" className={previewClass}>
              <label
                htmlFor="configuration-json-output"
                className={previewTitleClass}
              >
                <CodeBracketIcon aria-hidden="true" />
                JSON sau chỉnh sửa
              </label>
              <p className={mutedClass}>
                Cập nhật theo các giá trị trong form.
              </p>
              <textarea
                id="configuration-json-output"
                readOnly
                value={output}
                rows={20}
                className="mt-4 block h-[65vh] min-h-[400px] w-full resize-y rounded-[9px] border border-[color:var(--config-border)] bg-[var(--config-subtle)] p-4 [font-family:monospace] text-xs leading-[1.8] text-[color:var(--config-text)] focus:border-primary focus:outline-none [@media(max-width:640px)]:h-[45vh] [@media(max-width:640px)]:min-h-[300px]"
              />
            </aside>
          )}
        </div>
        <footer className="sticky bottom-0 z-[2] mt-5 flex items-center justify-between gap-4 rounded-xl border border-[color:var(--config-border)] bg-[var(--config-surface)] px-5 py-4 shadow-[0_-4px_20px_rgba(24,28,50,0.05)] [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:shrink-0 [&>button]:shrink-0 [@media(max-width:640px)]:flex-col [@media(max-width:640px)]:items-stretch [@media(max-width:640px)]:gap-3 [@media(max-width:640px)]:p-3.5 [@media(max-width:640px)]:[&>button]:w-full">
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center gap-2 ${
              submitted ? enabledClass : mutedClass
            }`}
          >
            {submitted ? (
              <>
                <CheckCircleIcon aria-hidden="true" />
                Đã ghi dữ liệu cấu hình vào bảng điều khiển.
              </>
            ) : (
              'Vui lòng kiểm tra kỹ trước khi lưu. Thay đổi cấu hình có thể ảnh hưởng đến hoạt động của hệ thống.'
            )}
          </div>
          <button
            type="submit"
            className="flex h-12 items-center gap-1.5 rounded bg-primary px-4 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[color:var(--config-accent)]"
          >
            <CheckCircleIcon aria-hidden="true" />
            Lưu cấu hình
          </button>
        </footer>
      </form>
    </div>
  )
}

export default ConfigurationGlobal
