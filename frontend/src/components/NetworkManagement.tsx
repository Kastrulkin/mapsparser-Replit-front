import { useToast } from '@/hooks/use-toast';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { browserAuthenticationAvailable, browserBearerToken } from '@/lib/browserSessionFetch';
import { networkManagementCopy } from '@/i18n/networkManagementCopy';
import type { DashboardOutletContext } from '@/types/business';
import { Building2, Link as LinkIcon, MapPin, Plus, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { NetworkXMLImport } from './NetworkXMLImport';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';

interface Network {
  id: string;
  name: string;
  description?: string;
}

interface BusinessLocation {
  id?: string;
  name: string;
  address: string;
  yandex_url: string;
}

export const NetworkManagement: React.FC = () => {
  const { t, language } = useLanguage();
  const [signIn, loadError, linkError] = networkManagementCopy[language];
  const { toast } = useToast();
  const { currentBusinessId, currentBusiness } = useOutletContext<DashboardOutletContext>();
  const [isNetwork, setIsNetwork] = useState<boolean>(false);
  const [networkLoadFailure, setNetworkLoadFailure] = useState<'auth' | 'load' | null>(null);
  const [networks, setNetworks] = useState<Network[]>([]);
  const [selectedNetworkId, setSelectedNetworkId] = useState<string>('');
  const [networkName, setNetworkName] = useState<string>('');
  const [networkDescription, setNetworkDescription] = useState<string>('');
  const [locations, setLocations] = useState<BusinessLocation[]>([
    { name: '', address: '', yandex_url: '' }
  ]);
  const [loading, setLoading] = useState(false);
  const [creatingNetwork, setCreatingNetwork] = useState(false);

  // Определяем, является ли текущий бизнес частью сети
  useEffect(() => {
    if (currentBusiness && currentBusiness.network_id) {
      setIsNetwork(true);
      setSelectedNetworkId(currentBusiness.network_id);
    }
  }, [currentBusiness]);



  const loadNetworks = useLatestCallback(async () => {
    setNetworkLoadFailure(null);
    try {
      const token = browserBearerToken();
      const response = await fetch('/api/networks', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 401) {
        setNetworkLoadFailure('auth');
        return;
      }
      const data = await response.json();
      if (response.ok && data.success && Array.isArray(data.networks)) {
        setNetworks(data.networks);
        if (data.networks.length > 0 && !selectedNetworkId) {
          setSelectedNetworkId(data.networks[0].id);
        }
      } else {
        setNetworkLoadFailure('load');
      }
    } catch (error) {
      console.error('Ошибка загрузки сетей:', error);
      setNetworkLoadFailure('load');
    }
  });

  useEffect(() => {
    loadNetworks();
  }, [loadNetworks]);

  const handleCreateNetwork = async () => {
    if (!networkName.trim()) {
      toast({
        title: t.common.error,
        description: t.dashboard.network.create.emptyName,
        variant: 'destructive'
      });
      return;
    }

    setCreatingNetwork(true);
    try {
      const token = browserBearerToken();
      if (!browserAuthenticationAvailable(token)) {
        toast({ title: t.common.error, description: signIn, variant: 'destructive' });
        return;
      }

      const response = await fetch('/api/networks', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: networkName,
          description: networkDescription
        })
      });

      if (response.status === 401) {
        toast({ title: t.common.error, description: signIn, variant: 'destructive' });
        return;
      }
      if (!response.ok) throw new Error(`Network creation failed (HTTP ${response.status})`);
      const data = await response.json();

      if (data.success) {
        const newNetworkId = data.network_id;
        toast({
          title: t.common.success,
          description: t.dashboard.network.create.success
        });
        setNetworkName('');
        setNetworkDescription('');
        await loadNetworks();
        setSelectedNetworkId(newNetworkId);

        // Автоматически добавляем текущий бизнес в сеть, если он есть
        if (currentBusinessId && currentBusiness) {
          try {
            const addResponse = await fetch(`/api/networks/${newNetworkId}/businesses`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                business_id: currentBusinessId
              })
            });

            if (!addResponse.ok) throw new Error(`Linking location failed (HTTP ${addResponse.status})`);
            toast({
              title: t.common.success,
              description: `${t.dashboard.network.businessAdded}: "${currentBusiness.name}"`
            });
            // Перезагружаем страницу для обновления списка бизнесов
            setTimeout(() => window.location.reload(), 1000);
          } catch (error) {
            console.error('Ошибка добавления бизнеса в сеть:', error);
            toast({ title: t.common.error, description: linkError, variant: 'destructive' });
          }
        }
      } else {
        throw new Error('Network creation response did not confirm success');
      }
    } catch (error: unknown) {
      console.error('Ошибка создания сети:', error);
      toast({
        title: t.common.error,
        description: t.dashboard.network.create.error,
        variant: 'destructive'
      });
    } finally {
      setCreatingNetwork(false);
    }
  };

  const handleAddLocation = () => {
    setLocations([...locations, { name: '', address: '', yandex_url: '' }]);
  };

  const handleRemoveLocation = (index: number) => {
    if (locations.length > 1) {
      setLocations(locations.filter((_, i) => i !== index));
    }
  };

  const handleLocationChange = (index: number, field: keyof BusinessLocation, value: string) => {
    const updated = [...locations];
    updated[index] = { ...updated[index], [field]: value };
    setLocations(updated);
  };

  const handleSaveLocations = async () => {
    if (!selectedNetworkId) {
      toast({
        title: t.common.error,
        description: t.dashboard.network.points.selectNetwork,
        variant: 'destructive'
      });
      return;
    }

    const validLocations = locations.filter(loc => loc.name.trim());
    if (validLocations.length === 0) {
      toast({
        title: t.common.error,
        description: t.dashboard.network.points.empty,
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const token = browserBearerToken();

      for (const location of validLocations) {
        const response = await fetch(`/api/networks/${selectedNetworkId}/businesses`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: location.name,
            address: location.address,
            yandex_url: location.yandex_url
          })
        });

        if (response.status === 401) {
          toast({ title: t.common.error, description: signIn, variant: 'destructive' });
          return;
        }
        if (!response.ok) throw new Error(`Saving a location failed (HTTP ${response.status})`);
      }

      toast({
        title: t.common.success,
        description: `${t.dashboard.network.points.success}: ${validLocations.length}`
      });

      // Очищаем форму
      setLocations([{ name: '', address: '', yandex_url: '' }]);

      // Перезагружаем страницу для обновления списка бизнесов
      window.location.reload();
    } catch (error: unknown) {
      toast({
        title: t.common.error,
        description: t.dashboard.network.points.error,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="rounded-3xl border-slate-200/80 bg-white shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-slate-950">{t.dashboard.network.title}</CardTitle>
        <CardDescription className="leading-6">
          {t.dashboard.network.subtitle}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Выбор типа */}
        <div className="space-y-4">
          <Label>{t.dashboard.network.type}</Label>
          <div className="grid gap-2 rounded-3xl border border-slate-200 bg-slate-50/70 p-2 sm:grid-cols-2">
            <Button
              variant={!isNetwork ? 'default' : 'outline'}
              onClick={() => setIsNetwork(false)}
              className={!isNetwork ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-white'}
            >
              {t.dashboard.network.singlePoint}
            </Button>
            <Button
              variant={isNetwork ? 'default' : 'outline'}
              onClick={async () => {
                setIsNetwork(true);
                // Если есть текущий бизнес и есть сеть - добавляем бизнес в сеть
                if (currentBusinessId && selectedNetworkId) {
                  try {
                    const token = browserBearerToken();
                    const response = await fetch(`/api/networks/${selectedNetworkId}/businesses`, {
                      method: 'POST',
                      headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                      },
                      body: JSON.stringify({
                        business_id: currentBusinessId
                      })
                    });

                    if (!response.ok) throw new Error(`Linking location failed (HTTP ${response.status})`);
                    toast({
                      title: t.common.success,
                      description: t.dashboard.network.businessAdded
                    });
                    setTimeout(() => window.location.reload(), 1000);
                  } catch (error) {
                    console.error('Ошибка добавления бизнеса в сеть:', error);
                    toast({ title: t.common.error, description: linkError, variant: 'destructive' });
                  }
                }
              }}
              className={isNetwork ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-white'}
            >
              {t.dashboard.network.network}
            </Button>
          </div>
        </div>

        {/* Форма создания сети */}
        {isNetwork && (
          <div className="space-y-5 border-t border-slate-100 pt-5">
            <div>
              <Label>{t.dashboard.network.create.title}</Label>
              <div className="mt-2 space-y-3 rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
                <div>
                  <Label htmlFor="network-name">{t.dashboard.network.create.name}</Label>
                  <Input
                    id="network-name"
                    value={networkName}
                    onChange={(e) => setNetworkName(e.target.value)}
                    placeholder={t.dashboard.network.create.namePlaceholder}
                  />
                </div>
                <div>
                  <Label htmlFor="network-description">{t.dashboard.network.create.description}</Label>
                  <Input
                    id="network-description"
                    value={networkDescription}
                    onChange={(e) => setNetworkDescription(e.target.value)}
                    placeholder={t.dashboard.network.create.descriptionPlaceholder}
                  />
                </div>
                <Button
                  onClick={handleCreateNetwork}
                  disabled={creatingNetwork || !networkName.trim()}
                  className="bg-slate-900 text-white hover:bg-slate-800"
                >
                  {creatingNetwork ? t.dashboard.network.create.creating : t.dashboard.network.create.submit}
                </Button>
              </div>
            </div>

            {networkLoadFailure && (
              <div role="alert" className="space-y-2 text-sm text-destructive">
                <p>{networkLoadFailure === 'auth' ? signIn : loadError}</p>
                <Button variant="outline" size="sm" onClick={loadNetworks}>
                  {t.dashboard.network.tryAgain}
                </Button>
              </div>
            )}

            {/* Выбор существующей сети */}
            {networks.length > 0 && (
              <div>
                <Label htmlFor="network-selection">{t.dashboard.network.select.label}</Label>
                <select
                  id="network-selection"
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2"
                  value={selectedNetworkId}
                  onChange={(e) => setSelectedNetworkId(e.target.value)}
                >
                  {networks.map((network) => (
                    <option key={network.id} value={network.id}>
                      {network.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* XML Import для сети */}
            {selectedNetworkId && (
              <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
                <NetworkXMLImport
                  networkId={selectedNetworkId}
                  onImportComplete={() => {
                    toast({
                      title: t.common.success,
                      description: t.dashboard.network.points.success
                    });
                    setTimeout(() => window.location.reload(), 1000);
                  }}
                />
              </div>
            )}

            {/* Добавление точек сети */}
            {(selectedNetworkId || networks.length > 0) && (
              <div className="space-y-4 border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between">
                  <Label>{t.dashboard.network.points.title}</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddLocation}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    {t.dashboard.network.points.add}
                  </Button>
                </div>

                {locations.map((location, index) => (
                  <Card key={index} className="rounded-3xl border-slate-200 bg-slate-50/60 p-4 shadow-none">
                    <div className="flex items-start justify-between mb-3">
                      <h4 className="font-medium">{t.dashboard.network.points.point} {index + 1}</h4>
                      {locations.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`${t.common.delete} · ${t.dashboard.network.points.point} ${index + 1}`}
                          onClick={() => handleRemoveLocation(index)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor={`location-name-${index}`}>
                          <Building2 className="w-4 h-4 inline mr-1" />
                          {t.dashboard.network.points.name}
                        </Label>
                        <Input
                          id={`location-name-${index}`}
                          value={location.name}
                          onChange={(e) => handleLocationChange(index, 'name', e.target.value)}
                          placeholder={t.dashboard.network.points.namePlaceholder}
                        />
                      </div>
                      <div>
                        <Label htmlFor={`location-address-${index}`}>
                          <MapPin className="w-4 h-4 inline mr-1" />
                          {t.dashboard.network.points.address}
                        </Label>
                        <Input
                          id={`location-address-${index}`}
                          value={location.address}
                          onChange={(e) => handleLocationChange(index, 'address', e.target.value)}
                          placeholder={t.dashboard.network.points.addressPlaceholder}
                        />
                      </div>
                      <div>
                        <Label htmlFor={`location-yandex-${index}`}>
                          <LinkIcon className="w-4 h-4 inline mr-1" />
                          {t.dashboard.network.points.mapLink}
                        </Label>
                        <Input
                          id={`location-yandex-${index}`}
                          type="url"
                          value={location.yandex_url}
                          onChange={(e) => handleLocationChange(index, 'yandex_url', e.target.value)}
                          placeholder={t.dashboard.network.points.mapLinkPlaceholder}
                        />
                      </div>
                    </div>
                  </Card>
                ))}

                <Button
                  onClick={handleSaveLocations}
                  disabled={loading || !selectedNetworkId}
                  className="w-full bg-slate-900 text-white hover:bg-slate-800"
                >
                  {loading ? t.dashboard.network.points.saving : t.dashboard.network.points.save}
                </Button>
              </div>
            )}
          </div>
        )}

        {!isNetwork && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-6 text-slate-600">
            {t.dashboard.network.singlePointMessage}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
