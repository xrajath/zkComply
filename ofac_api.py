import requests
import hashlib
import hmac
import json
from datetime import datetime
from typing import Dict, List, Optional, Tuple
import logging

class OFACAPIClient:
    """
    Client for integrating with OFAC sanctions API services
    Supports multiple API providers for redundancy and compliance
    """
    
    def __init__(self, config: Dict[str, str]):
        self.config = config
        self.logger = logging.getLogger(__name__)
        
        # API endpoints for different providers
        self.endpoints = {
            'ofac_api': 'https://api.ofac-api.com/v4/search',
            'sanctions_io': 'https://api.sanctions.io/v1/search',
            'easyofac': 'https://easyofac.com/api/search'
        }
    
    def check_sanctions_status(self, 
                             name: str, 
                             address: Optional[str] = None,
                             wallet_address: Optional[str] = None,
                             bank_details: Optional[Dict] = None) -> Dict:
        """
        Check if an individual/entity appears on sanctions lists
        
        Args:
            name: Full name of individual or entity
            address: Physical address
            wallet_address: Cryptocurrency wallet address
            bank_details: Dictionary containing bank account information
            
        Returns:
            Dictionary containing sanctions check results
        """
        results = {
            'is_sanctioned': False,
            'matches': [],
            'confidence_score': 0.0,
            'sources_checked': [],
            'timestamp': datetime.utcnow().isoformat()
        }
        
        try:
            # Check with primary OFAC API
            ofac_result = self._check_ofac_api(name, address, wallet_address)
            results['sources_checked'].append('OFAC_API')
            
            if ofac_result['matches']:
                results['is_sanctioned'] = True
                results['matches'].extend(ofac_result['matches'])
                results['confidence_score'] = max(results['confidence_score'], 
                                                ofac_result['confidence'])
            
            # Check with sanctions.io for additional coverage
            sanctions_io_result = self._check_sanctions_io(name, address)
            results['sources_checked'].append('SANCTIONS_IO')
            
            if sanctions_io_result['matches']:
                results['is_sanctioned'] = True
                results['matches'].extend(sanctions_io_result['matches'])
                results['confidence_score'] = max(results['confidence_score'],
                                                sanctions_io_result['confidence'])
            
            # Check wallet addresses against blockchain sanctions lists
            if wallet_address:
                crypto_result = self._check_crypto_sanctions(wallet_address)
                results['sources_checked'].append('CRYPTO_SANCTIONS')
                
                if crypto_result['is_sanctioned']:
                    results['is_sanctioned'] = True
                    results['matches'].extend(crypto_result['matches'])
            
            self.logger.info(f"Sanctions check completed for {name}: {results['is_sanctioned']}")
            
        except Exception as e:
            self.logger.error(f"Error during sanctions check: {str(e)}")
            results['error'] = str(e)
        
        return results
    
    def _check_ofac_api(self, name: str, address: Optional[str], 
                       wallet_address: Optional[str]) -> Dict:
        """Check against OFAC API service"""
        
        headers = {
            'Content-Type': 'application/json',
            'apiKey': self.config.get('ofac_api_key')
        }
        
        # Construct search payload
        payload = {
            "apiKey": self.config.get('ofac_api_key'),
            "cases": [{
                "name": name,
                "type": "individual"
            }]
        }
        
        # Add address if provided
        if address:
            payload["cases"][0]["address"] = address
        
        # Add crypto wallet if provided
        if wallet_address:
            payload["cases"][0]["ids"] = [{
                "type": "crypto_wallet",
                "id": wallet_address
            }]
        
        try:
            response = requests.post(
                self.endpoints['ofac_api'],
                headers=headers,
                json=payload,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                
                matches = []
                max_confidence = 0.0
                
                for case in data.get('results', []):
                    for match in case.get('matches', []):
                        confidence = float(match.get('score', 0)) / 100.0
                        max_confidence = max(max_confidence, confidence)
                        
                        matches.append({
                            'name': match.get('name'),
                            'list': match.get('source'),
                            'confidence': confidence,
                            'details': match
                        })
                
                return {
                    'matches': matches,
                    'confidence': max_confidence
                }
            else:
                self.logger.error(f"OFAC API error: {response.status_code}")
                return {'matches': [], 'confidence': 0.0}
                
        except requests.exceptions.RequestException as e:
            self.logger.error(f"OFAC API request failed: {str(e)}")
            return {'matches': [], 'confidence': 0.0}
    
    def _check_sanctions_io(self, name: str, address: Optional[str]) -> Dict:
        """Check against sanctions.io service"""
        
        headers = {
            'Authorization': f'Bearer {self.config.get("sanctions_io_key")}',
            'Content-Type': 'application/json'
        }
        
        payload = {
            'name': name,
            'sources': ['SDN', 'EU', 'UN', 'UK']  # Check multiple sanctions lists
        }
        
        if address:
            payload['address'] = address
        
        try:
            response = requests.post(
                self.endpoints['sanctions_io'],
                headers=headers,
                json=payload,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                
                matches = []
                max_confidence = 0.0
                
                for result in data.get('results', []):
                    confidence = float(result.get('match_score', 0))
                    max_confidence = max(max_confidence, confidence)
                    
                    matches.append({
                        'name': result.get('entity_name'),
                        'list': result.get('source_list'),
                        'confidence': confidence,
                        'details': result
                    })
                
                return {
                    'matches': matches,
                    'confidence': max_confidence
                }
            else:
                return {'matches': [], 'confidence': 0.0}
                
        except requests.exceptions.RequestException as e:
            self.logger.error(f"Sanctions.io request failed: {str(e)}")
            return {'matches': [], 'confidence': 0.0}
    
    def _check_crypto_sanctions(self, wallet_address: str) -> Dict:
        """Check cryptocurrency wallet against sanctions databases"""
        
        # Check against known sanctioned crypto addresses
        # This would integrate with services like Chainalysis, Elliptic, etc.
        
        try:
            # Placeholder for actual crypto sanctions checking
            # In production, integrate with:
            # - Chainalysis Sanctions API
            # - Elliptic Navigator API  
            # - TRM Labs API
            
            sanctioned_addresses = self._get_sanctioned_crypto_addresses()
            
            if wallet_address.lower() in sanctioned_addresses:
                return {
                    'is_sanctioned': True,
                    'matches': [{
                        'address': wallet_address,
                        'source': 'CRYPTO_SANCTIONS',
                        'confidence': 1.0
                    }]
                }
            
            return {'is_sanctioned': False, 'matches': []}
            
        except Exception as e:
            self.logger.error(f"Crypto sanctions check failed: {str(e)}")
            return {'is_sanctioned': False, 'matches': []}
    
    def _get_sanctioned_crypto_addresses(self) -> set:
        """
        Get list of sanctioned cryptocurrency addresses
        In production, this would pull from live sanctions databases
        """
        # This is a simplified example - in production you'd integrate
        # with real-time sanctions APIs
        return set([
            # Example sanctioned addresses would be loaded here
            # from OFAC's digital currency addresses list
        ])
    
    def generate_compliance_hash(self, user_data: Dict) -> str:
        """
        Generate a hash representing user's compliance status
        This hash is used in the ZK proof without revealing personal data
        """
        
        # Create deterministic hash from user data
        data_string = json.dumps({
            'name_hash': hashlib.sha256(user_data['name'].encode()).hexdigest(),
            'address_hash': hashlib.sha256(user_data.get('address', '').encode()).hexdigest(),
            'wallet_hash': hashlib.sha256(user_data.get('wallet', '').encode()).hexdigest(),
            'verification_timestamp': user_data.get('timestamp'),
            'kyc_provider': user_data.get('kyc_provider')
        }, sort_keys=True)
        
        return hashlib.sha256(data_string.encode()).hexdigest()
    
    def verify_kyc_credential(self, credential: str, signature: str) -> bool:
        """
        Verify a digitally signed KYC credential
        """
        try:
            # In production, verify digital signature using KYC provider's public key
            expected_signature = hmac.new(
                self.config.get('kyc_secret', '').encode(),
                credential.encode(),
                hashlib.sha256
            ).hexdigest()
            
            return hmac.compare_digest(signature, expected_signature)
            
        except Exception as e:
            self.logger.error(f"Credential verification failed: {str(e)}")
            return False