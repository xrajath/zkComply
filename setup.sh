#!/bin/bash

# ZK-OFAC Authentication System Setup Script
# This script sets up the complete development environment

set -e  # Exit on any error

echo "🚀 Setting up ZK-OFAC Authentication System..."
echo "================================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 16+ first."
        exit 1
    fi
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm first."
        exit 1
    fi
    
    # Check Python
    if ! command -v python3 &> /dev/null; then
        print_error "Python 3 is not installed. Please install Python 3.8+ first."
        exit 1
    fi
    
    # Check Rust (for circom compilation)
    if ! command -v cargo &> /dev/null; then
        print_warning "Rust is not installed. Installing Rust..."
        curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
        source ~/.cargo/env
    fi
    
    print_success "All prerequisites are available!"
}

# Install circom and snarkjs
install_circom() {
    print_status "Installing Circom and SnarkJS..."
    
    # Install circom
    if ! command -v circom &> /dev/null; then
        print_status "Installing Circom..."
        git clone https://github.com/iden3/circom.git /tmp/circom
        cd /tmp/circom
        cargo build --release
        cargo install --path circom
        cd - > /dev/null
    fi
    
    # Install snarkjs globally
    npm install -g snarkjs
    
    print_success "Circom and SnarkJS installed successfully!"
}

# Setup project directories
setup_directories() {
    print_status "Setting up project directories..."
    
    # Create main project structure
    mkdir -p zk-ofac-auth/{circuits,contracts,backend/{src,config},frontend/src/{components,pages,utils},scripts,tests,docs}
    
    # Create additional subdirectories
    mkdir -p zk-ofac-auth/circuits/build
    mkdir -p zk-ofac-auth/contracts/artifacts
    mkdir -p zk-ofac-auth/backend/keys
    mkdir -p zk-ofac-auth/frontend/public
    
    print_success "Project directories created successfully!"
}

# Install Node.js dependencies
install_node_dependencies() {
    print_status "Installing Node.js dependencies..."
    
    cd zk-ofac-auth
    
    # Initialize package.json
    cat > package.json << EOF
{
  "name": "zk-ofac-auth",
  "version": "1.0.0",
  "description": "Zero-Knowledge OFAC Authentication System",
  "main": "index.js",
  "scripts": {
    "compile:circuits": "cd circuits && ./compile.sh",
    "setup:ceremony": "cd circuits && ./setup_ceremony.sh",
    "deploy:contracts": "node scripts/deploy.js",
    "start:backend": "cd backend && python -m uvicorn src.server:app --reload",
    "start:frontend": "cd frontend && npm start",
    "test": "npm run test:circuits && npm run test:contracts",
    "test:circuits": "cd tests && node test_circuits.js",
    "test:contracts": "cd tests && node test_contracts.js"
  },
  "devDependencies": {
    "@nomicfoundation/hardhat-toolbox": "^3.0.2",
    "hardhat": "^2.17.0",
    "chai": "^4.3.7",
    "mocha": "^10.2.0"
  },
  "dependencies": {
    "snarkjs": "^0.7.0",
    "circomlib": "^2.0.5",
    "ethers": "^6.7.0",
    "@openzeppelin/contracts": "^4.9.0",
    "express": "^4.18.2",
    "cors": "^2.8.5"
  }
}
EOF
    
    # Install dependencies
    npm install
    
    # Setup frontend
    cd frontend
    npx create-react-app . --template typescript
    npm install ethers snarkjs
    
    cd ..
    print_success "Node.js dependencies installed successfully!"
}

# Install Python dependencies
install_python_dependencies() {
    print_status "Installing Python dependencies..."
    
    cd backend
    
    # Create virtual environment
    python3 -m venv venv
    source venv/bin/activate
    
    # Create requirements.txt
    cat > requirements.txt << EOF
fastapi==0.103.0
uvicorn==0.23.0
requests==2.31.0
cryptography==41.0.4
python-jose[cryptography]==3.3.0
python-multipart==0.0.6
pydantic==2.3.0
aiofiles==23.2.1
python-dotenv==1.0.0
httpx==0.24.1
pytest==7.4.0
pytest-asyncio==0.21.1
EOF
    
    # Install Python packages
    pip install -r requirements.txt
    
    cd ..
    print_success "Python dependencies installed successfully!"
}

# Setup Hardhat for smart contracts
setup_hardhat() {
    print_status "Setting up Hardhat..."
    
    cd contracts
    
    # Initialize Hardhat
    npx hardhat init --yes
    
    # Create hardhat.config.js
    cat > hardhat.config.js << EOF
require("@nomicfoundation/hardhat-toolbox");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    hardhat: {
      chainId: 1337
    },
    localhost: {
      url: "http://127.0.0.1:8545"
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    },
    polygon: {
      url: process.env.POLYGON_RPC_URL || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    }
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  }
};
EOF
    
    cd ..
    print_success "Hardhat setup completed successfully!"
}

# Create circuit compilation script
create_circuit_scripts() {
    print_status "Creating circuit compilation scripts..."
    
    cd circuits
    
    # Create compilation script
    cat > compile.sh << 'EOF'
#!/bin/bash

echo "🔧 Compiling Circom circuits..."

# Compile the main sanctions check circuit
echo "Compiling sanctions_check.circom..."
circom sanctions_check.circom --r1cs --wasm --sym --c -o build/

if [ $? -eq 0 ]; then
    echo "✅ Circuit compilation successful!"
    
    # Generate witness
    echo "📝 Generating witness generator..."
    cd build/sanctions_check_js
    node generate_witness.js sanctions_check.wasm input.json witness.wtns
    cd ../..
    
    echo "🎯 Circuit ready for proving key generation!"
else
    echo "❌ Circuit compilation failed!"
    exit 1
fi
EOF
    
    # Create trusted setup script
    cat > setup_ceremony.sh << 'EOF'
#!/bin/bash

echo "🔐 Setting up trusted ceremony for zk-SNARK..."

CIRCUIT_NAME="sanctions_check"
BUILD_DIR="build"

# Download powers of tau file (for testing - in production use a proper ceremony)
echo "📥 Downloading powers of tau file..."
if [ ! -f "ptau/powersOfTau28_hez_final_15.ptau" ]; then
    mkdir -p ptau
    wget -O ptau/powersOfTau28_hez_final_15.ptau https://hermez.s3-eu-west-1.amazonaws.com/powersOfTau28_hez_final_15.ptau
fi

# Generate proving and verification keys
echo "🗝️ Generating proving and verification keys..."
cd $BUILD_DIR

# Generate .zkey file
snarkjs groth16 setup ${CIRCUIT_NAME}.r1cs ../ptau/powersOfTau28_hez_final_15.ptau ${CIRCUIT_NAME}_0000.zkey

# Contribute to ceremony (in production, this should be done by multiple parties)
echo "test random text" | snarkjs zkey contribute ${CIRCUIT_NAME}_0000.zkey ${CIRCUIT_NAME}_0001.zkey --name="1st Contributor"

# Generate verification key
snarkjs zkey export verificationkey ${CIRCUIT_NAME}_0001.zkey verification_key.json

# Generate Solidity verifier
snarkjs zkey export solidityverifier ${CIRCUIT_NAME}_0001.zkey ../contracts/verifier.sol

cd ..

echo "🎉 Trusted setup completed successfully!"
echo "📁 Generated files:"
echo "   - Proving key: build/${CIRCUIT_NAME}_0001.zkey"
echo "   - Verification key: build/verification_key.json"
echo "   - Solidity verifier: contracts/verifier.sol"
EOF
    
    chmod +x compile.sh setup_ceremony.sh
    
    cd ..
    print_success "Circuit scripts created successfully!"
}

# Create environment files
create_env_files() {
    print_status "Creating environment configuration files..."
    
    # Backend environment
    cat > backend/.env.example << EOF
# OFAC API Configuration
OFAC_API_KEY=your_ofac_api_key_here
SANCTIONS_IO_KEY=your_sanctions_io_key_here
EASYOFAC_KEY=your_easyofac_key_here

# KYC Provider Settings
KYC_SECRET=your_kyc_secret_key_here
KYC_PROVIDER_URL=https://api.kyc-provider.com

# Database
DATABASE_URL=sqlite:///./compliance.db

# Security
SECRET_KEY=your_secret_key_here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Development
DEBUG=True
LOG_LEVEL=INFO
EOF
    
    # Frontend environment
    cat > frontend/.env.example << EOF
# Smart Contract Addresses
REACT_APP_COMPLIANCE_VERIFIER_ADDRESS=0x...
REACT_APP_PAYMENT_GATEWAY_ADDRESS=0x...

# Backend API
REACT_APP_API_URL=http://localhost:8000

# Network Configuration
REACT_APP_CHAIN_ID=1337
REACT_APP_RPC_URL=http://localhost:8545

# Development
REACT_APP_DEBUG=true
EOF
    
    # Root environment
    cat > .env.example << EOF
# Blockchain Network
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your-project-id
POLYGON_RPC_URL=https://polygon-mainnet.infura.io/v3/your-project-id
PRIVATE_KEY=your-private-key-for-deployment

# Etherscan API Keys (for contract verification)
ETHERSCAN_API_KEY=your-etherscan-api-key
POLYGONSCAN_API_KEY=your-polygonscan-api-key
EOF
    
    print_success "Environment files created successfully!"
}

# Create documentation
create_documentation() {
    print_status "Creating project documentation..."
    
    cd docs
    
    # Main README
    cat > ../README.md << 'EOF'
# ZK-OFAC Authentication System

A zero-knowledge proof-based system for OFAC sanctions compliance that preserves user privacy while ensuring regulatory adherence.

## 🌟 Features

- **Privacy-Preserving**: Zero-knowledge proofs ensure personal data never leaves user control
- **Regulatory Compliant**: Automated OFAC sanctions list screening
- **Blockchain-Based**: Immutable compliance records on blockchain
- **Real-Time Verification**: Instant compliance checking for payments and P2P transactions
- **Multi-Provider Support**: Integration with multiple KYC/sanctions APIs for redundancy

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Blockchain    │
│   (React)       │◄──►│   (Python)      │◄──►│   (Solidity)    │
│                 │    │                 │    │                 │
│ • Wallet UI     │    │ • KYC Provider  │    │ • Verifier      │
│ • Proof Gen     │    │ • OFAC API      │    │ • Payment       │
│ • Compliance    │    │ • Proof Service │    │ • Compliance    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

1. **Setup Environment**
   ```bash
   ./scripts/setup.sh
   ```

2. **Compile Circuits**
   ```bash
   npm run compile:circuits
   npm run setup:ceremony
   ```

3. **Deploy Contracts**
   ```bash
   npm run deploy:contracts
   ```

4. **Start Services**
   ```bash
   # Backend
   npm run start:backend
   
   # Frontend
   npm run start:frontend
   ```

## 📋 Prerequisites

- Node.js 16+
- Python 3.8+
- Rust (for Circom)
- MetaMask or compatible wallet

## 🔧 Development

See [SETUP.md](docs/SETUP.md) for detailed development instructions.

## 📖 API Documentation

See [API.md](docs/API.md) for complete API reference.

## 🧪 Testing

```bash
npm test
```

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.
EOF
    
    cd ..
    print_success "Documentation created successfully!"
}

# Main setup function
main() {
    print_status "Starting ZK-OFAC Authentication System setup..."
    
    check_prerequisites
    install_circom
    setup_directories
    install_node_dependencies
    install_python_dependencies
    setup_hardhat
    create_circuit_scripts
    create_env_files
    create_documentation
    
    print_success "🎉 Setup completed successfully!"
    echo
    echo "📋 Next Steps:"
    echo "1. Copy .env.example files to .env and fill in your API keys"
    echo "2. Run: npm run compile:circuits"
    echo "3. Run: npm run setup:ceremony"
    echo "4. Run: npm run deploy:contracts"
    echo "5. Start the backend: npm run start:backend"
    echo "6. Start the frontend: npm run start:frontend"
    echo
    echo "📚 Read the documentation in the docs/ folder for more details"
    echo "🔗 Happy building with Zero-Knowledge proofs! 🚀"
}

# Run main function
main "$@"