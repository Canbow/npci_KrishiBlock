import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

const BACKEND_URL = 'http://localhost:5000'; // Replace with local IP e.g. http://192.168.1.X:5000 when testing on physical mobile device

interface Asset {
  assetId: string;
  farmerId: string;
  farmerName: string;
  commodity: string;
  weightKg: number;
  grade: string;
  warehouseId: string;
  estimatedValueINR: number;
  status: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'AGENT' | 'FARMER'>('FARMER');
  
  // Warehouse Agent Form State
  const [farmerId, setFarmerId] = useState('FARM-8821');
  const [farmerName, setFarmerName] = useState('Rajesh Farmer');
  const [commodity, setCommodity] = useState('Wheat');
  const [weightKg, setWeightKg] = useState('5000');
  const [grade, setGrade] = useState('Grade A');
  const [warehouseId, setWarehouseId] = useState('WH-PUNJAB-01');
  const [estimatedValueINR, setEstimatedValueINR] = useState('125000');
  
  // Loading & Assets state
  const [isMinting, setIsMinting] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [requestingLoanAssetId, setRequestingLoanAssetId] = useState<string | null>(null);

  const fetchAssets = async () => {
    try {
      setLoadingAssets(true);
      const res = await fetch(`${BACKEND_URL}/api/assets`);
      if (res.ok) {
        const data = await res.json();
        setAssets(data);
      }
    } catch (err) {
      console.log('Error fetching assets:', err);
    } finally {
      setLoadingAssets(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleMintAsset = async () => {
    if (!commodity || !weightKg || !grade || !estimatedValueINR) {
      Alert.alert('Error', 'Please fill in all crop details.');
      return;
    }

    try {
      setIsMinting(true);
      const response = await fetch(`${BACKEND_URL}/api/assets/mint`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerId,
          farmerName,
          commodity,
          weightKg: parseFloat(weightKg),
          grade,
          warehouseId,
          estimatedValueINR: parseFloat(estimatedValueINR)
        })
      });

      const data = await response.json();
      if (response.ok) {
        Alert.alert('RWA Asset Minted!', `Asset ID: ${data.asset.assetId}\nTx Hash: ${data.txHash.slice(0, 16)}...`);
        fetchAssets();
        setActiveTab('FARMER');
      } else {
        Alert.alert('Minting Failed', data.error || 'Server error');
      }
    } catch (err: any) {
      Alert.alert('Network Error', err.message || 'Cannot connect to backend server');
    } finally {
      setIsMinting(false);
    }
  };

  const handleRequestLoan = async (asset: Asset) => {
    try {
      setRequestingLoanAssetId(asset.assetId);
      const requestedAmountINR = Math.round(asset.estimatedValueINR * 0.70); // Request 70% LTV

      const response = await fetch(`${BACKEND_URL}/api/loans/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerId: asset.farmerId,
          farmerVpa: `${asset.farmerId.toLowerCase()}@upi`,
          assetId: asset.assetId,
          requestedAmountINR
        })
      });

      const data = await response.json();
      if (response.ok) {
        Alert.alert(
          'Loan Underwritten & Pledged!',
          `Citi Approval Ref: ${data.underwritingResult.citiReferenceId}\nApproved Credit: ₹${data.loanRecord.approvedAmountINR.toLocaleString()}\nStatus: Collateral Pledged on Fabric Blockchain.`
        );
        fetchAssets();
      } else {
        Alert.alert('Loan Request Failed', data.error || data.message || 'Underwriting rejected');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Network error');
    } finally {
      setRequestingLoanAssetId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🌾 KrishiBlock Mobile</Text>
        <Text style={styles.headerSubtitle}>NPCI Drunix RWA Collateral Portal</Text>

        {/* Tab Selector */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'FARMER' && styles.activeTabButton]}
            onPress={() => setActiveTab('FARMER')}
          >
            <Text style={[styles.tabText, activeTab === 'FARMER' && styles.activeTabText]}>
              👨‍🌾 Farmer Portal
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'AGENT' && styles.activeTabButton]}
            onPress={() => setActiveTab('AGENT')}
          >
            <Text style={[styles.tabText, activeTab === 'AGENT' && styles.activeTabText]}>
              🏬 Warehouse Agent
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {activeTab === 'AGENT' ? (
          /* Warehouse Agent View */
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Tokenize Agricultural Yield (Mint RWA)</Text>
            <Text style={styles.cardSubtitle}>Issue blockchain-backed collateral receipt for stored crops</Text>

            <Text style={styles.label}>Farmer ID</Text>
            <TextInput style={styles.input} value={farmerId} onChangeText={setFarmerId} />

            <Text style={styles.label}>Commodity Type</Text>
            <TextInput style={styles.input} value={commodity} onChangeText={setCommodity} placeholder="e.g. Wheat, Paddy, Cotton" />

            <Text style={styles.label}>Weight (Kg)</Text>
            <TextInput style={styles.input} value={weightKg} onChangeText={setWeightKg} keyboardType="numeric" />

            <Text style={styles.label}>Quality Grade</Text>
            <TextInput style={styles.input} value={grade} onChangeText={setGrade} placeholder="Grade A / Grade B" />

            <Text style={styles.label}>Warehouse ID</Text>
            <TextInput style={styles.input} value={warehouseId} onChangeText={setWarehouseId} />

            <Text style={styles.label}>Estimated Market Value (₹)</Text>
            <TextInput style={styles.input} value={estimatedValueINR} onChangeText={setEstimatedValueINR} keyboardType="numeric" />

            <TouchableOpacity style={styles.mintButton} onPress={handleMintAsset} disabled={isMinting}>
              {isMinting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.mintButtonText}>⚡ Mint RWA Token on Fabric</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          /* Farmer Portal View */
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Tokenized Crop Collateral</Text>
              <TouchableOpacity onPress={fetchAssets}>
                <Text style={styles.refreshText}>Refresh</Text>
              </TouchableOpacity>
            </View>

            {loadingAssets ? (
              <ActivityIndicator size="large" color="#10B981" style={{ marginTop: 20 }} />
            ) : assets.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No tokenized assets found.</Text>
                <Text style={styles.emptySubtext}>Switch to Warehouse Agent tab to mint crop receipts.</Text>
              </View>
            ) : (
              assets.map((asset) => (
                <View key={asset.assetId} style={styles.assetCard}>
                  <View style={styles.assetHeader}>
                    <Text style={styles.assetTitle}>{asset.commodity} ({asset.grade})</Text>
                    <View style={[styles.badge, asset.status === 'PLEDGED' ? styles.pledgedBadge : styles.mintedBadge]}>
                      <Text style={styles.badgeText}>{asset.status}</Text>
                    </View>
                  </View>

                  <Text style={styles.assetDetail}>Asset ID: {asset.assetId}</Text>
                  <Text style={styles.assetDetail}>Quantity: {asset.weightKg.toLocaleString()} Kg</Text>
                  <Text style={styles.assetValue}>Value: ₹{asset.estimatedValueINR.toLocaleString('en-IN')}</Text>

                  {asset.status === 'MINTED' ? (
                    <TouchableOpacity
                      style={styles.loanButton}
                      onPress={() => handleRequestLoan(asset)}
                      disabled={requestingLoanAssetId === asset.assetId}
                    >
                      {requestingLoanAssetId === asset.assetId ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.loanButtonText}>🚀 1-Click Request Instant Loan (70% LTV)</Text>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.pledgedBox}>
                      <Text style={styles.pledgedBoxText}>
                        🔒 Pledged as collateral for Citi Loan. Cash disbursed via NPCI UPI.
                      </Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A'
  },
  header: {
    padding: 20,
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: '#334155'
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#10B981'
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2
  },
  tabContainer: {
    flexDirection: 'row',
    marginTop: 16,
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 4
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8
  },
  activeTabButton: {
    backgroundColor: '#10B981'
  },
  tabText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600'
  },
  activeTabText: {
    color: '#FFFFFF'
  },
  scrollContent: {
    padding: 16
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155'
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 16
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
    marginTop: 10,
    marginBottom: 4
  },
  input: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 14
  },
  mintButton: {
    backgroundColor: '#10B981',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20
  },
  mintButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15
  },
  section: {
    marginTop: 4
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  refreshText: {
    color: '#10B981',
    fontSize: 13
  },
  emptyCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 30,
    alignItems: 'center'
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 15,
    fontWeight: '600'
  },
  emptySubtext: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4
  },
  assetCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155'
  },
  assetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  assetTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12
  },
  mintedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)'
  },
  pledgedBadge: {
    backgroundColor: 'rgba(217, 119, 6, 0.2)'
  },
  badgeText: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: 'bold'
  },
  assetDetail: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2
  },
  assetValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F59E0B',
    marginTop: 8
  },
  loanButton: {
    backgroundColor: '#002D62',
    borderColor: '#2563EB',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 12
  },
  loanButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13
  },
  pledgedBox: {
    backgroundColor: 'rgba(217, 119, 6, 0.1)',
    borderColor: 'rgba(217, 119, 6, 0.3)',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginTop: 12
  },
  pledgedBoxText: {
    color: '#F59E0B',
    fontSize: 12
  }
});
