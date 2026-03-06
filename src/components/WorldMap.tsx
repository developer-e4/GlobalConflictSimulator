import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { Country } from '../types';
import { cn } from '../lib/utils';

interface MapProps {
  countries: Country[];
  selectedCountryId: string | null;
  onSelectCountry: (id: string) => void;
  battleCountryIds?: string[];
}

const WorldMap: React.FC<MapProps> = ({ countries, selectedCountryId, onSelectCountry, battleCountryIds = [] }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [mapData, setMapData] = useState<any>(null);

  useEffect(() => {
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then(res => res.json())
      .then(data => {
        setMapData(data);
      });
  }, []);

  useEffect(() => {
    if (!mapData || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    svg.selectAll('*').remove();

    const projection = d3.geoMercator()
      .scale(width / 6.5)
      .translate([width / 2, height / 1.5]);

    const path = d3.geoPath().projection(projection);

    const g = svg.append('g');

    const world = topojson.feature(mapData, mapData.objects.countries) as any;

    g.selectAll('path')
      .data(world.features)
      .enter()
      .append('path')
      .attr('d', path)
      .attr('class', 'transition-colors duration-200 cursor-pointer')
      .attr('fill', (d: any) => {
        const countryName = d.properties.name;
        const country = countries.find(c => 
          c.name.toLowerCase() === countryName.toLowerCase() ||
          countryName.toLowerCase().includes(c.name.toLowerCase())
        );
        
        if (country?.id === selectedCountryId) return '#3b82f6';
        if (battleCountryIds.includes(country?.id || '')) return '#ef4444';
        if (country?.isAtWar) return '#991b1b';
        return '#1f2937';
      })
      .attr('stroke', (d: any) => {
        const countryName = d.properties.name;
        const country = countries.find(c => 
          c.name.toLowerCase() === countryName.toLowerCase() ||
          countryName.toLowerCase().includes(c.name.toLowerCase()) ||
          c.name.toLowerCase().includes(countryName.toLowerCase())
        );
        if (country?.id === selectedCountryId) return '#60a5fa';
        if (battleCountryIds.includes(country?.id || '')) return '#f87171';
        return '#374151';
      })
      .attr('stroke-width', (d: any) => {
        const countryName = d.properties.name;
        const country = countries.find(c => 
          c.name.toLowerCase() === countryName.toLowerCase() ||
          countryName.toLowerCase().includes(c.name.toLowerCase()) ||
          c.name.toLowerCase().includes(countryName.toLowerCase())
        );
        return (country?.id === selectedCountryId || battleCountryIds.includes(country?.id || '')) ? 1.5 : 0.5;
      })
      .on('click', (event, d: any) => {
        const countryName = d.properties.name;
        // Try exact match, then partial match
        let country = countries.find(c => c.name.toLowerCase() === countryName.toLowerCase());
        if (!country) {
          country = countries.find(c => 
            countryName.toLowerCase().includes(c.name.toLowerCase()) || 
            c.name.toLowerCase().includes(countryName.toLowerCase())
          );
        }
        
        if (country) {
          onSelectCountry(country.id);
        } else {
          console.log("No country found for:", countryName);
        }
      })
      .on('mouseenter', function(event, d: any) {
        const countryName = d.properties.name;
        const country = countries.find(c => 
          c.name.toLowerCase() === countryName.toLowerCase() ||
          countryName.toLowerCase().includes(c.name.toLowerCase())
        );
        if (!country || country.id !== selectedCountryId) {
          d3.select(this).attr('fill', '#374151');
        }
      })
      .on('mouseleave', function(event, d: any) {
        const countryName = d.properties.name;
        const country = countries.find(c => 
          c.name.toLowerCase() === countryName.toLowerCase() ||
          countryName.toLowerCase().includes(c.name.toLowerCase())
        );
        
        if (country?.id === selectedCountryId) {
          d3.select(this).attr('fill', '#3b82f6');
        } else if (country?.isAtWar) {
          d3.select(this).attr('fill', '#ef4444');
        } else {
          d3.select(this).attr('fill', '#1f2937');
        }
      });

    const zoom = d3.zoom()
      .scaleExtent([1, 8]);

    svg.call(zoom as any);

    // Function to zoom to a specific country
    const zoomToCountry = (countryId: string) => {
      const country = countries.find(c => c.id === countryId);
      if (!country) return;

      const feature = world.features.find((f: any) => {
        const name = f.properties.name.toLowerCase();
        const target = country.name.toLowerCase();
        return name === target || name.includes(target) || target.includes(name);
      });

      if (feature) {
        const bounds = path.bounds(feature);
        const dx = bounds[1][0] - bounds[0][0];
        const dy = bounds[1][1] - bounds[0][1];
        const x = (bounds[0][0] + bounds[1][0]) / 2;
        const y = (bounds[0][1] + bounds[1][1]) / 2;
        const scale = Math.max(1, Math.min(8, 0.9 / Math.max(dx / width, dy / height)));
        const translate = [width / 2 - scale * x, height / 2 - scale * y];

        svg.transition()
          .duration(750)
          .call(zoom.transform as any, d3.zoomIdentity.translate(translate[0], translate[1]).scale(scale));
      }
    };

    const markers = g.selectAll('.conflict-marker')
      .data(countries.filter(c => c.isAtWar))
      .enter()
      .append('g')
      .attr('class', 'conflict-marker')
      .attr('transform', (d: any) => {
        const feature = world.features.find((f: any) => {
          const name = f.properties.name.toLowerCase();
          const target = d.name.toLowerCase();
          return name === target || name.includes(target) || target.includes(name);
        });
        if (feature) {
          const centroid = path.centroid(feature);
          return `translate(${centroid[0]}, ${centroid[1]})`;
        }
        return 'translate(-100, -100)';
      });

    markers.each(function(d: any) {
      const intensity = d.conflictIntensity || 50;
      const baseRadius = 2 + (intensity / 100) * 6;
      const pulseEndRadius = baseRadius * 3;
      const duration = 3 - (intensity / 100) * 2.5;

      const marker = d3.select(this);
      
      marker.append('circle')
        .attr('r', baseRadius)
        .attr('fill', '#ef4444')
        .attr('class', 'animate-pulse');

      marker.append('circle')
        .attr('r', baseRadius * 2)
        .attr('fill', 'none')
        .attr('stroke', '#ef4444')
        .attr('stroke-width', 1)
        .attr('opacity', 0.5)
        .append('animate')
        .attr('attributeName', 'r')
        .attr('from', baseRadius)
        .attr('to', pulseEndRadius)
        .attr('dur', `${duration}s`)
        .attr('repeatCount', 'indefinite');
    });

    // Add country name labels
    const labels = g.selectAll('.country-label')
      .data(world.features.filter((f: any) => {
        const name = f.properties.name.toLowerCase();
        return countries.some(c => {
          const target = c.name.toLowerCase();
          return name === target || name.includes(target) || target.includes(name);
        });
      }))
      .enter()
      .append('text')
      .attr('class', 'country-label pointer-events-none')
      .attr('x', (d: any) => path.centroid(d)[0])
      .attr('y', (d: any) => path.centroid(d)[1])
      .attr('text-anchor', 'middle')
      .attr('font-size', '6px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('fill', 'rgba(255, 255, 255, 0.6)')
      .attr('text-transform', 'uppercase')
      .attr('style', 'letter-spacing: 0.05em; text-shadow: 0 0 2px rgba(0,0,0,0.8);')
      .text((d: any) => d.properties.name);

    // Update zoom behavior to also scale labels
    zoom.on('zoom', (event) => {
      g.attr('transform', event.transform);
      labels.attr('font-size', `${Math.max(2, 6 / event.transform.k)}px`)
            .attr('opacity', event.transform.k > 1.5 ? 0.8 : 0.4);
    });

    // If a country is selected, zoom to it
    if (selectedCountryId) {
      zoomToCountry(selectedCountryId);
    }

  }, [mapData, countries, selectedCountryId, onSelectCountry]);

  return (
    <div className="w-full h-full bg-[#0a0a0a] relative overflow-hidden rounded-xl border border-white/10">
      <div className="absolute top-4 left-4 z-10 w-64">
        <div className="relative">
          <input 
            type="text"
            placeholder="Search nations..."
            className="w-full bg-black/60 backdrop-blur-md border border-white/10 rounded-lg py-2 pl-10 pr-4 text-xs focus:outline-none focus:border-blue-500/50 transition-colors"
            onChange={(e) => {
              const term = e.target.value.toLowerCase();
              if (term.length > 1) {
                const found = countries.find(c => c.name.toLowerCase().includes(term));
                if (found) onSelectCountry(found.id);
              }
            }}
          />
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>
        </div>
      </div>
      <svg ref={svgRef} className="w-full h-full" />
      <div className="absolute bottom-4 left-4 flex flex-col gap-2 pointer-events-none">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
          <span className="text-[10px] uppercase tracking-wider text-white/50 font-mono">Live Conflict Feed</span>
        </div>
      </div>
    </div>
  );
};

export default WorldMap;
