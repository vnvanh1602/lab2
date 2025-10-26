import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, Alert, Platform, Modal, FlatList, ActivityIndicator, Image } from 'react-native';
import { FontAwesome5, MaterialIcons, AntDesign, Ionicons } from '@expo/vector-icons';

// CHÚ Ý: Đổi địa chỉ IP này thành IP thực tế của máy tính đang chạy Server Java (VD: 192.168.100.2)
// Dùng 10.0.2.2 nếu chạy trên Android Emulator.
const BASE_URL = Platform.OS === 'android' ? 'http://172.19.200.222:8080/api' : 'http://localhost:8080/api';

const PRIMARY_COLOR = '#0066FF'; // Màu xanh dương chính
const SECONDARY_COLOR = '#28A745'; // Màu xanh lá cây (Success)
const DANGER_COLOR = '#FF3B30'; // Màu đỏ (Danger)
const TEXT_GRAY = '#666';
const BG_LIGHT_GRAY = '#f4f4f4';
const BORDER_GRAY = '#e0e0e0'; // Thêm màu viền

const App = () => {
  const [currentScreen, setCurrentScreen] = useState('Login');
  const [userRole, setUserRole] = useState(null); // <-- ĐÃ SỬA: Xóa chữ 'r' thừa
  const [dataList, setDataList] = useState([]); // Dùng chung cho các module Admin
  const [lichTapList, setLichTapList] = useState([]);
  const [ptList, setPtList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [thongKeData, setThongKeData] = useState([]);
  const [selectedLichTap, setSelectedLichTap] = useState(null);
  const [activeTab, setActiveTab] = useState('TrangChu');
  const [loggedInUser, setLoggedInUser] = useState(null);

  // --- TRẠNG THÁI ĐĂNG NHẬP ---
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // --- Utility Functions ---

  const showMessage = (title, message) => {
    Alert.alert(title, message, [{ text: 'OK' }]);
  };

  const fetchData = async (endpoint, setter) => {
    setLoading(true);
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setter(data);
    } catch (error) {
      setter([]);
      showMessage('Lỗi Kết Nối', `Không thể tải dữ liệu. Vui lòng kiểm tra Server Spring Boot.`, true);
    } finally {
      setLoading(false);
    }
  };

  const fetchLichTap = () => fetchData('/lichtap', setLichTapList);
  const fetchPTList = () => fetchData('/nhanvien?chucVu=PT', setPtList);

  const fetchCurrentModule = (moduleName) => {
    switch(moduleName) {
        case 'KhachHang': fetchData('/khachhang', setDataList); break;
        case 'GoiTap': fetchData('/goitap', setDataList); break;
        case 'NhanVien': fetchData('/nhanvien', setDataList); break;
        case 'LichTapAdmin': fetchData('/lichtap', setDataList); break;
    }
  }

  const fetchThongKe = async () => {
    setLoading(true);
    try {
      const currentYear = new Date().getFullYear();
      const response = await fetch(`${BASE_URL}/thongke/doanhthu/nam/${currentYear}`);
      const data = await response.json();
      setThongKeData(data);
    } catch (error) {
      showMessage('Lỗi Thống Kê', 'Không thể tải dữ liệu thống kê.', true);
    } finally {
      setLoading(false);
    }
  };

  // --- Lifecycles & Handlers ---

  useEffect(() => {
    if (userRole && currentScreen !== 'Login') { // Fetch data only if logged in
        if (userRole === 'Admin' && currentScreen !== 'HomeAdmin' && currentScreen !== 'ThongKe') {
            fetchCurrentModule(currentScreen);
        }
        if (currentScreen === 'LichTapStudent') {
            fetchLichTap();
            fetchPTList();
        }
        if (currentScreen === 'ThongKe') {
            fetchThongKe();
        }
    }
  }, [currentScreen, userRole]); // Re-fetch when screen or role changes

  // --- HÀM XỬ LÝ ĐĂNG NHẬP (ĐÃ KẾT NỐI API BACKEND) ---
  const handleLoginAttempt = async (intendedRole) => {
    if (username === '' || password === '') {
        showMessage('Lỗi', 'Vui lòng nhập tên đăng nhập và mật khẩu.');
        return;
    }

    setLoading(true); // Bật loading
    try {
        const response = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        if (response.ok) {
            const user = await response.json();

            if (user.role !== intendedRole) {
                 showMessage('Lỗi Đăng Nhập', `Tài khoản này là ${user.role}, không phải ${intendedRole}.`);
                 setLoading(false); // Tắt loading nếu vai trò sai
                 return;
            }

            setUserRole(user.role);
            let hoTen = user.username === 'admin' ? 'Quản Trị Viên' : 'Chi Anh';
            let phone = user.username === 'admin' ? '000 000 0000' : '0909 123 464';
            setLoggedInUser({ ...user, hoTen: hoTen, phone: phone, diemThuong: 205 }); // Lưu thông tin người dùng
            setCurrentScreen(user.role === 'Admin' ? 'HomeAdmin' : 'HomeStudent');
            setActiveTab('TrangChu');
            setUsername('');
            setPassword('');

        } else if (response.status === 401) {
            showMessage('Lỗi Đăng Nhập', 'Sai tên đăng nhập hoặc mật khẩu.');
        } else {
            showMessage('Lỗi Đăng Nhập', `Đăng nhập thất bại. Mã lỗi: ${response.status}.`);
        }

    } catch (error) {
        showMessage('Lỗi Hệ Thống', `Không thể kết nối đến Server. Vui lòng kiểm tra địa chỉ IP và Server Backend.`);
    } finally {
        setLoading(false); // Đảm bảo loading luôn tắt
    }
  }

  const handleLogout = () => {
      setUserRole(null);
      setLoggedInUser(null);
      setCurrentScreen('Login');
  }

  const handleRegisterLichTap = (lichTapId) => {
      showMessage('Đăng ký Thành Công', `Bạn đã đăng ký lịch tập ID: ${lichTapId}.`);
  }

  const handleDelete = async (id, endpoint) => {
    Alert.alert(
      'Xác nhận xóa',
      'Bạn có chắc chắn muốn xóa mục này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await fetch(`${BASE_URL}${endpoint}/${id}`, {
                method: 'DELETE',
              });

              if (response.status === 204) {
                showMessage('Thành công', 'Xóa mục thành công!');
                fetchCurrentModule(currentScreen); // Tải lại sau khi xóa
              } else {
                const errorText = await response.text();
                showMessage('Lỗi Xóa', `Xóa thất bại: ${response.status} ${errorText}`);
              }
            } catch (error) {
              showMessage('Lỗi Hệ Thống', `Không thể xóa: ${error.message}`);
            } finally {
                setLoading(false);
            }
          },
        },
      ],
    );
  };

  // --- Render Screens ---

   const renderLogin = () => (
    <View style={styles.container}>
      {loading && ( // Hiển thị overlay khi loading
            <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={styles.loadingText}>Đang xử lý...</Text>
            </View>
        )}
      <Text style={styles.logoText}>MAIDO GYM</Text>
      <Text style={styles.welcomeText}>Hệ thống quản lý phòng tập</Text>

      <View style={styles.loginForm}>
        <Text style={styles.formTitle}>Đăng nhập</Text>
        <TextInput
            style={styles.input}
            placeholder="Tên đăng nhập (VD: admin/student)"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none" // Không tự viết hoa
        />
        <TextInput
            style={styles.input}
            placeholder="Mật khẩu (VD: 123)"
            secureTextEntry={true}
            value={password}
            onChangeText={setPassword}
        />

        {/* Nút bấm có disabled */}
        <TouchableOpacity
            style={[styles.loginBtn, loading && styles.disabledButton]} // Thêm style khi bị disabled
            onPress={() => handleLoginAttempt('Admin')}
            disabled={loading} // Bị vô hiệu hóa khi loading
        >
          <Text style={styles.loginBtnText}>Đăng nhập (Admin)</Text>
        </TouchableOpacity>
        <TouchableOpacity
            style={[styles.loginBtn, styles.loginBtnStudent, loading && styles.disabledButton]}
            onPress={() => handleLoginAttempt('Student')}
            disabled={loading}
        >
          <Text style={styles.loginBtnText}>Đăng nhập (Học viên)</Text>
        </TouchableOpacity>

         <Text style={styles.noteText}>*Nhập tài khoản đã tạo (admin/123, student/123).</Text>
      </View>
    </View>
  );

  // --- CÁC HÀM RENDER KHÁC GIỮ NGUYÊN ---
    const renderHomeAdmin = () => (
        <View style={styles.container}>
            <View style={styles.adminHeader}>
                <Text style={styles.adminTitle}>ADMIN Dashboard</Text>
                <TouchableOpacity onPress={handleLogout}><AntDesign name="logout" size={24} color="#fff" /></TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.cardSection}><Text style={styles.sectionHeader}>Quản lý</Text><View style={styles.cardGrid}>
                    <DashboardCard title="Khách Hàng" icon="users" iconType={FontAwesome5} onPress={() => setCurrentScreen('KhachHang')} color="#007bff" />
                    <DashboardCard title="Gói Tập" icon="dollar-sign" iconType={FontAwesome5} onPress={() => setCurrentScreen('GoiTap')} color="#FF9500" />
                    <DashboardCard title="Nhân Viên" icon="briefcase" iconType={FontAwesome5} onPress={() => setCurrentScreen('NhanVien')} color="#AF52DE" />
                    <DashboardCard title="Lịch Tập" icon="calendar-alt" iconType={FontAwesome5} onPress={() => setCurrentScreen('LichTapAdmin')} color="#34C759" />
                    <DashboardCard title="Báo Cáo" icon="chart-bar" iconType={FontAwesome5} onPress={() => setCurrentScreen('ThongKe')} color="#DC3545" />
                </View></View>
            </ScrollView>
        </View>
    );
    const renderHomeStudent = () => (
        <View style={styles.container}>
            <StudentHomeHeader />
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.greetingSection}>
                    <View>
                        <Text style={styles.greetingText}>Xin chào, {loggedInUser?.hoTen || loggedInUser?.username}</Text>
                        <Text style={styles.rewardPoints}><FontAwesome5 name="medal" size={16} color="#FFD700" /> 205 điểm</Text>
                    </View>
                    <TouchableOpacity style={styles.orderButton}><Text style={styles.orderButtonText}>Lịch tôi</Text></TouchableOpacity>
                </View>
                 <View style={styles.mainFeatureGrid}>
                    <FeatureCard icon="calendar-plus-o" text="Đăng ký Lịch" color="#FF6347" onPress={() => setActiveTab('LichTapStudent')} />
                    <FeatureCard icon="clock" text="Lịch Cá Nhân" color="#007bff" onPress={() => showMessage('Tính năng', 'Xem lịch cá nhân')} />
                    <FeatureCard icon="dumbbell" text="Bài tập" color="#20B2AA" onPress={() => showMessage('Tính năng', 'Xem bài tập')} />
                    <FeatureCard icon="percent" text="Ưu đãi" color="#FFD700" onPress={() => showMessage('Tính năng', 'Xem ưu đãi')} />
                    <FeatureCard icon="map-marker-alt" text="Phòng Gym" color="#6f42c1" onPress={() => showMessage('Tính năng', 'Tìm phòng gym')} />
                </View>
                 <View style={styles.bannerSection}>
                    <Text style={styles.bannerTitle}>SALE CUỐI TUẦN</Text>
                    <Text style={styles.bannerSubtitle}>Giảm giá 30% gói PT</Text>
                    <TouchableOpacity style={styles.bannerBtn}><Text style={styles.bannerBtnText}>XEM</Text></TouchableOpacity>
                </View>
            </ScrollView>
            <FooterNavigation activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout} />
        </View>
    );
    const renderModuleAdmin = (title, moduleName) => (
      <View style={styles.container}>
        <ScreenHeader title={title} onBack={() => setCurrentScreen('HomeAdmin')} />
        <View style={styles.searchBarAdmin}>
          <TextInput style={styles.searchInputAdmin} placeholder="Tìm kiếm..." value={searchQuery} onChangeText={setSearchQuery}/>
          <TouchableOpacity style={styles.addBtnAdmin} onPress={() => setModalVisible(true)}><AntDesign name="plus" size={24} color="#fff" /></TouchableOpacity>
        </View>
        {loading ? <ActivityIndicator size="large" color={PRIMARY_COLOR}/> : (
          <FlatList
            data={dataList} keyExtractor={item => item.id}
            renderItem={({ item }) => (<AdminCard item={item} moduleName={moduleName} onDelete={(id) => handleDelete(id, `/${moduleName.toLowerCase()}`)} />)}
            contentContainerStyle={{ paddingBottom: 80 }}
            ListEmptyComponent={<Text style={styles.emptyText}>Không có dữ liệu.</Text>}
          />
        )}
        <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
           <AddEditGenericModal title={`Thêm ${title.replace('Quản Lý ', '')}`} onClose={() => setModalVisible(false)} onSubmit={(data) => showMessage('Info', `Thêm: ${JSON.stringify(data)}`)} moduleName={moduleName} />
        </Modal>
      </View>
    );
    const renderLichTapStudent = () => (
        <View style={styles.container}>
            <ScreenHeader title="Đăng Ký Lịch Học" onBack={() => setActiveTab('TrangChu')} />
             <Text style={styles.dataHeader}>Các lớp học đang mở</Text>
             <FlatList data={lichTapList} keyExtractor={item => item.id}
              renderItem={({ item }) => <LichTapStudentItem lt={item} ptName={"HLV A"} onRegister={() => setSelectedLichTap(item)} />}
              ListEmptyComponent={<Text style={styles.emptyText}>Không có lịch học.</Text>} />
             {selectedLichTap && <Modal animationType="slide" transparent={true} visible={!!selectedLichTap} onRequestClose={() => setSelectedLichTap(null)}>
                <ConfirmRegisterModal lichTap={selectedLichTap} ptName={"HLV A"} onClose={() => setSelectedLichTap(null)} onConfirm={() => handleRegisterLichTap(selectedLichTap.id)} />
             </Modal>}
        </View>
      );
    const renderThongKe = () => (
        <View style={styles.container}>
            <ScreenHeader title="Báo Cáo Doanh Thu" onBack={() => setCurrentScreen('HomeAdmin')} />
             {loading ? <ActivityIndicator size="large" color={PRIMARY_COLOR}/> : <ScrollView contentContainerStyle={{ padding: 10 }}>
                <Text style={styles.sectionHeader}>Doanh Thu 2025</Text>
                {thongKeData.map((item, index) => <View key={index} style={styles.monthlyRow}><Text>Tháng {item.thang}</Text><Text>{formatCurrency(item.tongDoanhThu)}</Text></View>)}
                {thongKeData.length === 0 && <Text style={styles.emptyText}>Không có dữ liệu.</Text>}
             </ScrollView>}
        </View>
    );
    const renderStudentAccountScreen = () => (
      <View style={styles.container}>
        <StudentAccountHeader user={loggedInUser} onBack={() => setActiveTab('TrangChu')} />
        <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.accountSection}><Text style={styles.sectionHeader}>Lịch của tôi</Text><View style={styles.orderStatusGrid}>
                <OrderStatusItem icon="hourglass-half" text="Đang xử lý" color="#FFD700" />
                <OrderStatusItem icon="shipping-fast" text="Đang tập" color={PRIMARY_COLOR} />
                <OrderStatusItem icon="check-circle" text="Hoàn thành" color={SECONDARY_COLOR} />
                <OrderStatusItem icon="undo" text="Hủy/Đổi" color="#FF6347" />
            </View></View>
            <View style={styles.accountSection}><Text style={styles.sectionHeader}>Tài khoản</Text>
                <AccountMenuItem icon="user-circle" text="Thông tin cá nhân" />
                <AccountMenuItem icon="clipboard-list" text="Lịch sử giao dịch" />
            </View>
            <TouchableOpacity style={styles.logoutButtonFinal} onPress={handleLogout}><Text style={styles.logoutButtonText}>Đăng Xuất</Text></TouchableOpacity>
        </ScrollView>
        <FooterNavigation activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout} />
      </View>
  );


  // --- Main Render Switch ---

  if (userRole === 'Admin') {
    switch (currentScreen) {
        case 'KhachHang': return renderModuleAdmin("Quản Lý Khách Hàng", 'khachhang');
        case 'GoiTap': return renderModuleAdmin("Quản Lý Gói Tập", 'goitap');
        case 'NhanVien': return renderModuleAdmin("Quản Lý Nhân Viên", 'nhanvien');
        case 'LichTapAdmin': return renderModuleAdmin("Quản Lý Lịch Tập", 'lichtap');
        case 'ThongKe': return renderThongKe();
        default: return renderHomeAdmin();
    }
  } else if (userRole === 'Student') {
    switch (activeTab) {
        case 'TrangChu': return renderHomeStudent();
        case 'TaiKhoan': return renderStudentAccountScreen();
        case 'LichTapStudent': return renderLichTapStudent();
        default: return renderHomeStudent(); // Các tab khác sẽ hiển thị trang chủ
    }
  } else {
    return renderLogin();
  }
};

// --- Helper Components & Styles ---

const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

const StudentAccountHeader = ({ user, onBack }) => (
    <View style={styles.accountHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.profileIcon}><FontAwesome5 name="user" size={30} color={PRIMARY_COLOR} /></View>
        <Text style={styles.accountName}>{user?.hoTen || user?.username}</Text>
        <Text style={styles.accountPhone}>{user?.phone || 'Chưa cập nhật'}</Text>
        <View style={styles.rewardContainer}>
            <FontAwesome5 name="coins" size={16} color="#FFD700" />
            <Text style={styles.rewardPointsValue}>205</Text>
        </View>
    </View>
);

const OrderStatusItem = ({ icon, text, color }) => (
  <View style={styles.orderStatusItem}>
    <FontAwesome5 name={icon} size={24} color={color} />
    <Text style={styles.orderStatusText}>{text}</Text>
  </View>
);

const AccountMenuItem = ({ icon, text, onPress }) => (
  <TouchableOpacity style={styles.accountMenuItem} onPress={onPress}>
    <FontAwesome5 name={icon} size={20} color={PRIMARY_COLOR} style={{ marginRight: 15 }} />
    <Text style={styles.accountMenuItemText}>{text}</Text>
    <MaterialIcons name="keyboard-arrow-right" size={24} color={TEXT_GRAY} />
  </TouchableOpacity>
);

const FeaturedItem = ({ title, price, imageSource }) => (
  <TouchableOpacity style={styles.featuredItem}>
    {/* Thẻ chứa ảnh (sử dụng placeholder) */}
    <Image source={{ uri: imageSource }} style={styles.featuredImage} onError={(e) => console.log('Image load error:', e.nativeEvent.error)}/>
    <Text style={styles.featuredTitle}>{title}</Text>
    <Text style={styles.featuredPrice}>{price}</Text>
  </TouchableOpacity>
);

const ScreenHeader = ({ title, onBack, isHome }) => (
  <View style={styles.header}>
    {!isHome && (
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <AntDesign name="arrowleft" size={24} color="#fff" />
        </TouchableOpacity>
    )}
    <Text style={styles.headerTitle}>{title}</Text>
  </View>
);

const FooterNavigation = ({ activeTab, setActiveTab, onLogout }) => (
  <View style={styles.footerNav}>
    <TouchableOpacity style={styles.footerNavItem} onPress={() => setActiveTab('TrangChu')}>
      <Ionicons name={activeTab === 'TrangChu' ? 'home' : 'home-outline'} size={24} color={activeTab === 'TrangChu' ? PRIMARY_COLOR : TEXT_GRAY} />
      <Text style={[styles.footerNavText, activeTab === 'TrangChu' && { color: PRIMARY_COLOR }]}>Trang chủ</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.footerNavItem} onPress={() => setActiveTab('LichTapStudent')}>
      <Ionicons name={activeTab === 'LichTapStudent' ? 'calendar' : 'calendar-outline'} size={24} color={activeTab === 'LichTapStudent' ? PRIMARY_COLOR : TEXT_GRAY} />
      <Text style={[styles.footerNavText, activeTab === 'LichTapStudent' && { color: PRIMARY_COLOR }]}>Lịch Tập</Text>
    </TouchableOpacity>
    <View style={styles.footerNavItemPlaceholder}>
         <Ionicons name="add-circle" size={50} color={PRIMARY_COLOR} />
    </View>
    <TouchableOpacity style={styles.footerNavItem} onPress={() => setActiveTab('GioHang')}>
      <Ionicons name={activeTab === 'GioHang' ? 'cart' : 'cart-outline'} size={24} color={activeTab === 'GioHang' ? PRIMARY_COLOR : TEXT_GRAY} />
      <Text style={[styles.footerNavText, activeTab === 'GioHang' && { color: PRIMARY_COLOR }]}>Giỏ hàng</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.footerNavItem} onPress={() => setActiveTab('TaiKhoan')}>
      <Ionicons name={activeTab === 'TaiKhoan' ? 'person' : 'person-outline'} size={24} color={activeTab === 'TaiKhoan' ? PRIMARY_COLOR : TEXT_GRAY} />
      <Text style={[styles.footerNavText, activeTab === 'TaiKhoan' && { color: PRIMARY_COLOR }]}>Tài khoản</Text>
    </TouchableOpacity>
  </View>
);

const DashboardCard = ({ title, icon, iconType: Icon, onPress, color }) => (
  <TouchableOpacity style={[styles.dashboardCard, { borderColor: color, borderWidth: 1 }]} onPress={onPress}>
    <Icon name={icon} size={30} color={color} style={{ marginBottom: 10 }} />
    <Text style={styles.dashboardCardTitle}>{title}</Text>
  </TouchableOpacity>
);

const AdminCard = ({ item, moduleName, onDelete }) => {
    let name = item.hoTen || item.tenGoi || item.maNhanVien || item.tenLop || `ID: ${item.id?.substring(0, 8)}...`;
    let detail = item.soDienThoai || item.thoiHanNgay || item.chucVu || item.ngayTap ? `Chi tiết: ${item.soDienThoai || item.thoiHanNgay || item.chucVu || item.ngayTap}` : 'N/A';
    let price = item.giaBan ? formatCurrency(item.giaBan) : '';

    return (
        <View style={styles.adminListItem}>
          <View style={styles.adminListInfo}>
            <Text style={styles.adminListName}>{name}</Text>
            {price !== '' && <Text style={styles.adminListPrice}>{price}</Text>}
            <Text style={styles.adminListDetail}>{detail}</Text>
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity style={[styles.actionBtn, styles.editBtn]}>
                <AntDesign name="edit" size={18} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => onDelete(item.id)}>
                <AntDesign name="delete" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
    );
};
const FeatureCard = ({ icon, text, color, onPress }) => (
  <TouchableOpacity style={styles.featureCard} onPress={onPress}>
    <FontAwesome5 name={icon} size={24} color={color} />
    <Text style={styles.featureCardText}>{text}</Text>
  </TouchableOpacity>
);
const AddEditGenericModal = ({ title, onClose, onSubmit, moduleName }) => {
    // Basic modal, needs implementation
    return (
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>{title}</Text>
                <Text>Form fields go here for {moduleName}</Text>
                 <View style={styles.modalActions}>
                  <TouchableOpacity style={[styles.modalButton, { backgroundColor: TEXT_GRAY }]} onPress={onClose}>
                    <Text style={styles.modalButtonText}>Hủy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalButton, { backgroundColor: SECONDARY_COLOR }]} onPress={onSubmit}>
                    <Text style={styles.modalButtonText}>Lưu</Text>
                  </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};
const ConfirmRegisterModal = ({ lichTap, ptName, onClose, onConfirm }) => (
  <View style={styles.modalOverlay}>
    <View style={styles.modalContent}>
      <Text style={styles.modalTitle}>Xác Nhận Đăng Ký</Text>
      <Text style={styles.modalText}>Bạn muốn đăng ký lớp:</Text>
      <Text style={styles.modalTextBold}>{lichTap?.tenLop}</Text>
      <Text style={styles.modalText}>Thời gian: {lichTap?.ngayTap} ({lichTap?.gioBatDau} - {lichTap?.gioKetThuc})</Text>
      <Text style={styles.modalText}>Với HLV: {ptName}</Text>

      <View style={styles.modalActions}>
        <TouchableOpacity style={[styles.modalButton, styles.modalCloseButton]} onPress={onClose}>
          <Text style={styles.modalButtonText}>Hủy</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.modalButton, styles.modalSubmitButton]} onPress={onConfirm}>
          <Text style={styles.modalButtonText}>Xác Nhận</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
);
const LichTapStudentItem = ({ lt, ptName, onRegister }) => (
    <View style={styles.lichTapStudentItem}>
        <View style={styles.lichTapContent}>
            <Text style={styles.lichTapTitle}>{lt.tenLop}</Text>
            <Text style={styles.lichTapDetail}>HLV: {ptName || 'Đang cập nhật'}</Text>
            <Text style={styles.lichTapDetailTime}>Ngày: {lt.ngayTap}</Text>
            <Text style={styles.lichTapDetailTime}>Thời gian: {lt.gioBatDau} - {lt.gioKetThuc}</Text>
            <Text style={styles.lichTapSlots}>Còn {lt.soLuongToiDa} chỗ trống</Text>
        </View>
        <TouchableOpacity style={styles.registerLichTapBtn} onPress={onRegister}>
            <Text style={styles.registerLichTapBtnText}>Đăng Ký</Text>
        </TouchableOpacity>
    </View>
);


// --- STYLES ---

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_LIGHT_GRAY,
  },
  scrollContent: {
    paddingBottom: 80, // Make space for footer nav
  },
  // --- Login Screen ---
  logoText: {
    fontSize: 48,
    fontWeight: '900',
    color: PRIMARY_COLOR,
    textAlign: 'center',
    marginTop: 80,
    marginBottom: 10,
  },
  welcomeText: {
    fontSize: 18,
    color: TEXT_GRAY,
    textAlign: 'center',
    marginBottom: 40,
  },
  loginForm: {
    padding: 20,
    marginHorizontal: 20,
    backgroundColor: '#fff',
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
  },
  formTitle: {
      fontSize: 22,
      fontWeight: 'bold',
      marginBottom: 20,
      textAlign: 'center',
      color: PRIMARY_COLOR,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  loginBtn: {
    backgroundColor: PRIMARY_COLOR,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  loginBtnStudent: {
      backgroundColor: SECONDARY_COLOR,
  },
  loginBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  noteText: {
      fontSize: 12,
      color: DANGER_COLOR,
      marginTop: 15,
      textAlign: 'center',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },

  // --- Admin Header ---
  adminHeader: {
    backgroundColor: PRIMARY_COLOR,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adminTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },

  // --- Dashboard Card ---
  cardSection: {
    marginTop: 10,
    paddingHorizontal: 15,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    color: TEXT_GRAY,
    marginBottom: 15,
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  dashboardCard: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  dashboardCardTitle: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    color: TEXT_GRAY,
    marginTop: 10,
  },

  // --- General Header ---
  header: {
    backgroundColor: PRIMARY_COLOR,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  backButton: {
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },

  // --- Admin List Item (CRUD screen) ---
  searchBarAdmin: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    marginBottom: 15,
    marginTop: 10,
  },
  searchInputAdmin: {
    flex: 1,
    height: 48,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 15,
    marginRight: 10,
    borderWidth: 1,
    borderColor: BORDER_GRAY,
  },
  addBtnAdmin: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: SECONDARY_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  adminListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: '#fff',
  },
  adminListInfo: {
    flex: 1,
    marginRight: 10,
  },
  adminListName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  adminListDetail: {
    fontSize: 14,
    color: TEXT_GRAY,
    marginTop: 4,
  },
  adminListPrice: {
      fontSize: 16,
      fontWeight: '600',
      color: DANGER_COLOR,
      marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
  },
  actionBtn: {
    padding: 8,
    borderRadius: 8,
    marginLeft: 8,
    backgroundColor: PRIMARY_COLOR,
  },
  deleteBtn: {
    backgroundColor: DANGER_COLOR,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: TEXT_GRAY,
  },

  // --- Student Home Styles ---
  studentHomeHeader: {
    backgroundColor: PRIMARY_COLOR,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flex: 1,
    marginHorizontal: 10,
  },
  searchInputHome: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 2,
  },
  greetingSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    margin: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 3,
  },
  greetingText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
  },
  rewardPoints: {
      fontSize: 15,
      color: '#FFD700',
      fontWeight: '600',
      marginTop: 5,
  },
  orderButton: {
    backgroundColor: DANGER_COLOR,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  orderButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  mainFeatureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: 15,
  },
  featureCard: {
    width: '30%',
    alignItems: 'center',
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  featureCardText: {
    fontSize: 13,
    marginTop: 8,
    color: '#333',
    textAlign: 'center',
  },
  bannerSection: {
    backgroundColor: '#FF6347',
    margin: 15,
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  bannerSubtitle: {
    fontSize: 14,
    color: '#ffe0d4',
    textAlign: 'center',
  },
  bannerBtn: {
    backgroundColor: '#fff',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginTop: 15,
  },
  bannerBtnText: {
    color: '#FF6347',
    fontWeight: 'bold',
    fontSize: 14,
  },
   featuredSection: {
    marginTop: 20,
    marginBottom: 10,
  },
  featuredItem: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    marginLeft: 15,
    alignItems: 'center',
    width: 130,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  featuredImage: {
    width: 100,
    height: 100,
    borderRadius: 5,
    marginBottom: 8,
    backgroundColor: BG_LIGHT_GRAY, // Placeholder color
  },
  featuredImagePlaceholder: { // Dùng nếu không có Image
    width: 100,
    height: 100,
    borderRadius: 5,
    marginBottom: 8,
    backgroundColor: BG_LIGHT_GRAY,
  },
  featuredTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#333',
  },
  featuredPrice: {
    fontSize: 12,
    color: PRIMARY_COLOR,
    marginTop: 5,
  },

  // --- Student Account Screen ---
  accountHeader: {
    backgroundColor: PRIMARY_COLOR,
    paddingVertical: 20,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 8,
  },
  backBtn: {
      position: 'absolute',
      left: 15,
      top: Platform.OS === 'android' ? 45 : 25,
      zIndex: 10,
  },
  profileIcon: {
    backgroundColor: '#fff',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#eee',
  },
  accountName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 5,
  },
  accountPhone: {
    fontSize: 15,
    color: '#f0f0f0',
    marginTop: 5,
  },
  rewardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 15,
    paddingVertical: 5,
    paddingHorizontal: 12,
    marginTop: 10,
    marginBottom: 10,
  },
  rewardPointsValue: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 8,
    fontSize: 14,
  },
  accountSection: {
    backgroundColor: '#fff',
    marginHorizontal: 10,
    marginTop: 15,
    borderRadius: 10,
    paddingVertical: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },
  sectionHeaderStudent: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    paddingHorizontal: 15,
  },
  sectionHeaderWithButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 15,
  },
  viewAllText: {
    color: PRIMARY_COLOR,
    fontSize: 14,
  },
  orderStatusGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  orderStatusItem: {
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  orderStatusText: {
    fontSize: 12,
    marginTop: 5,
    color: TEXT_GRAY,
    textAlign: 'center',
  },
  accountMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  accountMenuItemText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  fabButton: {
    position: 'absolute',
    bottom: 80, // Above footer nav
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: SECONDARY_COLOR,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  logoutButtonFinal: {
    backgroundColor: DANGER_COLOR,
    padding: 15,
    marginHorizontal: 40,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },

  // --- Footer Navigation ---
  footerNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    backgroundColor: '#fff',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    alignItems: 'flex-start',
  },
  footerNavItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 5,
  },
  footerNavText: {
    fontSize: 12,
    color: TEXT_GRAY,
    marginTop: 2,
  },
  footerNavItemPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    marginTop: -20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: '#f4f4f4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
   // --- Thong Ke Styles ---
  statBox: {
    backgroundColor: PRIMARY_COLOR,
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  statLabel: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.8,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 5,
  },
  monthlyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_GRAY,
    marginHorizontal: 10,
  },
  monthlyText: {
    fontSize: 16,
    color: '#555',
  },
  monthlyValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
  },
  // --- Lich Tap Student Item ---
  lichTapStudentItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 15,
    marginHorizontal: 15,
    marginVertical: 8,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lichTapContent: {
    flex: 1,
  },
  lichTapTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
    marginBottom: 5,
  },
  lichTapDetail: {
    fontSize: 14,
    color: TEXT_GRAY,
  },
  lichTapDetailTime: {
    fontSize: 14,
    color: '#777',
    marginTop: 2,
  },
  lichTapSlots: {
    fontSize: 13,
    color: '#FF6347',
    fontWeight: 'bold',
    marginTop: 5,
  },
  registerLichTapBtn: {
    backgroundColor: SECONDARY_COLOR,
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  registerLichTapBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  // --- Common Modal Styles ---
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 25,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: PRIMARY_COLOR,
  },
  modalText: {
    fontSize: 16,
    marginBottom: 10,
    color: TEXT_GRAY,
    textAlign: 'center',
  },
  modalTextBold: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: PRIMARY_COLOR,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
  },
  modalButton: {
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 10,
    minWidth: 120,
    alignItems: 'center',
  },
  modalCloseButton: {
     backgroundColor: TEXT_GRAY,
  },
  modalSubmitButton: {
     backgroundColor: SECONDARY_COLOR,
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default App;