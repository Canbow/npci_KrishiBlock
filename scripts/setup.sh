#!/usr/bin/env bash
# ==============================================================================
# KrishiBlock Local Environment Setup & Fabric Network Orchestration Script
# Target OS: Ubuntu Linux (20.04 LTS / 22.04 LTS / 24.04 LTS)
# ==============================================================================

set -e

RED='\030[0;31m'
GREEN='\032[0;32m'
BLUE='\034[0;34m'
YELLOW='\033[1;33m'
NC='\030[0m' # No Color

echo -e "${BLUE}======================================================================${NC}"
echo -e "${BLUE}🌾 KrishiBlock Environment Setup & Hyperledger Fabric Orchestration${NC}"
echo -e "${BLUE}======================================================================${NC}"

# 1. Dependency Checks
echo -e "\n${YELLOW}[1/5] Checking System Dependencies...${NC}"

# Check Node.js
if command -v node >/dev/null 2>&1; then
  NODE_VERSION=$(node -v)
  echo -e "${GREEN}✔ Node.js installed: ${NODE_VERSION}${NC}"
else
  echo -e "${RED}✘ Node.js not found. Installing Node.js v20 LTS...${NC}"
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

# Check Docker
if command -v docker >/dev/null 2>&1; then
  DOCKER_VERSION=$(docker --version)
  echo -e "${GREEN}✔ Docker installed: ${DOCKER_VERSION}${NC}"
else
  echo -e "${RED}✘ Docker not found. Installing Docker Engine...${NC}"
  sudo apt-get update
  sudo apt-get install -y ca-certificates curl gnupg lsb-release
  sudo mkdir -p /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
    $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
  sudo apt-get update
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
  sudo usermod -aG docker $USER
fi

# Check Docker Compose
if docker compose version >/dev/null 2>&1; then
  echo -e "${GREEN}✔ Docker Compose plugin detected.${NC}"
else
  echo -e "${RED}✘ Docker Compose plugin missing. Installing docker-compose-plugin...${NC}"
  sudo apt-get install -y docker-compose-plugin
fi

# 2. Fabric Binaries & Samples Setup
echo -e "\n${YELLOW}[2/5] Checking Hyperledger Fabric Binaries & Docker Images...${NC}"
FABRIC_VERSION="2.5.4"
CA_VERSION="1.5.7"

if [ ! -d "fabric-samples" ]; then
  echo -e "${BLUE}Downloading Hyperledger Fabric binaries & docker images (v${FABRIC_VERSION})...${NC}"
  curl -sSL https://bit.ly/2ysbOFE | bash -s -- ${FABRIC_VERSION} ${CA_VERSION}
else
  echo -e "${GREEN}✔ fabric-samples directory present.${NC}"
fi

export PATH=$PATH:$(pwd)/fabric-samples/bin

if command -v peer >/dev/null 2>&1; then
  echo -e "${GREEN}✔ Fabric Peer binary verified: $(peer version | grep Version)${NC}"
else
  echo -e "${RED}✘ Fabric binaries not found in PATH. Exporting PATH...${NC}"
  export PATH=$PATH:$(pwd)/fabric-samples/bin
fi

# 3. Build KrishiBlock Smart Contract (Chaincode)
echo -e "\n${YELLOW}[3/5] Building KrishiBlock Chaincode...${NC}"
cd blockchain
npm install
npm run build
cd ..
echo -e "${GREEN}✔ Chaincode compiled successfully to blockchain/dist${NC}"

# 4. Spin Up Fabric Test Network
echo -e "\n${YELLOW}[4/5] Starting Hyperledger Fabric Test Network & Channel...${NC}"
if [ -d "fabric-samples/test-network" ]; then
  cd fabric-samples/test-network
  ./network.sh down
  ./network.sh up createChannel -c drunix-channel -ca -s couchdb
  
  echo -e "\n${YELLOW}[5/5] Deploying KrishiAssetToken Chaincode to drunix-channel...${NC}"
  ./network.sh deployCC \
    -c drunix-channel \
    -ccn krishiblock \
    -ccp ../../blockchain \
    -ccl typescript
    
  echo -e "${GREEN}✔ KrishiAssetToken Smart Contract deployed successfully on drunix-channel!${NC}"
  cd ../..
else
  echo -e "${RED}✘ fabric-samples/test-network directory missing. High-fidelity dev mode fallback available for backend.${NC}"
fi

# 5. Install Dependencies Across Monorepo
echo -e "\n${YELLOW}Installing Backend & Web Dashboard npm packages...${NC}"
(cd backend && npm install)
(cd web-dashboard && npm install)
(cd mobile-app && npm install)

echo -e "\n${GREEN}======================================================================${NC}"
echo -e "${GREEN}🎉 KrishiBlock Monorepo Setup Complete!${NC}"
echo -e "${GREEN}======================================================================${NC}"
echo -e "To start components:"
echo -e "  1. Backend API:      cd backend && npm run dev"
echo -e "  2. Web Dashboard:    cd web-dashboard && npm run dev"
echo -e "  3. Mobile App:       cd mobile-app && npm start"
echo -e "${GREEN}======================================================================${NC}"
